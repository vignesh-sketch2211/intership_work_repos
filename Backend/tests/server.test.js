process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_jest_suite';
process.env.OPENROUTER_API_KEY = 'test_openrouter_key';

const fs = require('fs');
const path = require('path');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const mockChatCreate = jest.fn();
const mockUploadStream = jest.fn();

jest.mock('../config/openRounter', () => ({
  getAiClient: () => ({
    chat: {
      completions: {
        create: mockChatCreate,
      },
    },
  }),
}));

jest.mock('../config/Cloudinary', () => ({
  uploader: {
    upload_stream: mockUploadStream,
  },
}));

jest.mock('../models/User', () => {
  const users = [];
  let idCounter = 1;

  const makeDoc = (raw) => ({
    ...raw,
    toObject() {
      return { ...raw };
    },
  });

  const makeQuery = (result) => ({
    select(fields) {
      if (typeof fields === 'string' && fields.includes('+password')) {
        return Promise.resolve(result ? makeDoc(result) : null);
      }
      if (Array.isArray(result)) {
        return {
          sort: () =>
            Promise.resolve(
              result.map((u) => {
                const copy = { ...u };
                delete copy.password;
                return copy;
              })
            ),
        };
      }
      return Promise.resolve(result ? makeDoc(result) : null);
    },
    then(resolve, reject) {
      return Promise.resolve(result ? makeDoc(result) : null).then(resolve, reject);
    },
  });

  return {
    __reset: () => {
      users.length = 0;
      idCounter = 1;
    },
    findOne: jest.fn((query) => {
      const match = users.find((u) => u.email === query.email) || null;
      return makeQuery(match);
    }),
    findById: jest.fn((id) => {
      const match = users.find((u) => u._id === id) || null;
      return Promise.resolve(match ? makeDoc(match) : null);
    }),
    find: jest.fn((query) => {
      const neId = query?._id?.$ne;
      const filtered = neId ? users.filter((u) => u._id !== neId) : [...users];
      return makeQuery(filtered);
    }),
    create: jest.fn(async (data) => {
      const newUser = {
        _id: `507f1f77bcf86cd79943901${idCounter++}`,
        name: data.name,
        email: data.email,
        password: data.password,
        role: data.role || 'user',
      };
      users.push(newUser);
      return makeDoc(newUser);
    }),
    exists: jest.fn(async (query) => users.some((u) => u._id === query._id)),
  };
});

jest.mock('../models/Task', () => {
  const tasks = [];
  let taskCounter = 1;

  return {
    __reset: () => {
      tasks.length = 0;
      taskCounter = 1;
    },
    create: jest.fn(async (data) => {
      const doc = {
        _id: `507f1f77bcf86cd79943902${taskCounter++}`,
        description: '',
        status: 'pending',
        priority: 'medium',
        ...data,
        createdAt: new Date().toISOString(),
      };
      tasks.push(doc);
      return doc;
    }),
    find: jest.fn((query) => ({
      sort: jest.fn(async () => tasks.filter((t) => t.user === query.user)),
    })),
    findOne: jest.fn(async (query) =>
      tasks.find((t) => t._id === query._id && t.user === query.user) || null
    ),
    findOneAndUpdate: jest.fn(async (query, updates) => {
      const idx = tasks.findIndex((t) => t._id === query._id && t.user === query.user);
      if (idx === -1) return null;
      tasks[idx] = { ...tasks[idx], ...updates };
      return tasks[idx];
    }),
    findOneAndDelete: jest.fn(async (query) => {
      const idx = tasks.findIndex((t) => t._id === query._id && t.user === query.user);
      if (idx === -1) return null;
      const [removed] = tasks.splice(idx, 1);
      return removed;
    }),
  };
});

jest.mock('../models/Message', () => {
  const messages = [];
  let msgCounter = 1;

  return {
    __reset: () => {
      messages.length = 0;
      msgCounter = 1;
    },
    create: jest.fn(async (data) => {
      const msg = {
        _id: `507f1f77bcf86cd79943903${msgCounter++}`,
        ...data,
        createdAt: new Date().toISOString(),
      };
      messages.push(msg);
      return msg;
    }),
    find: jest.fn((query) => ({
      sort: () => ({
        limit: async () => {
          const pairs = query?.$or || [];
          return messages.filter((m) =>
            pairs.some((p) => m.sender === p.sender && m.receiver === p.receiver)
          );
        },
      }),
    })),
  };
});

const User = require('../models/User');
const Task = require('../models/Task');
const Message = require('../models/Message');
const errorHandler = require('../middleware/errorMiddleware');
const initializeChatSocket = require('../sockets/chatSocket');
const app = require('../server');

const createdUploadFiles = [];

describe('Backend API integration tests', () => {
  const userAId = '507f1f77bcf86cd799439011';
  const userBId = '507f1f77bcf86cd799439012';
  let tokenA;
  let tokenB;

  beforeEach(() => {
    User.__reset();
    Task.__reset();
    Message.__reset();
    mockChatCreate.mockReset();
    mockUploadStream.mockReset();
    tokenA = jwt.sign({ id: userAId, role: 'user' }, process.env.JWT_SECRET, { expiresIn: '1h' });
    tokenB = jwt.sign({ id: userBId, role: 'user' }, process.env.JWT_SECRET, { expiresIn: '1h' });
  });

  afterAll(async () => {
    for (const filePath of createdUploadFiles) {
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
      }
    }
  });

  describe('Server, Health, 404, and CORS', () => {
    test('GET /api and /health return 200', async () => {
      const apiRes = await request(app).get('/api');
      expect(apiRes.statusCode).toBe(200);
      expect(apiRes.body.success).toBe(true);

      const healthRes = await request(app).get('/health');
      expect(healthRes.statusCode).toBe(200);
      expect(healthRes.body.status).toBe('ok');
    });

    test('Unknown route returns 404 JSON', async () => {
      const res = await request(app).get('/does-not-exist');
      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });

    test('Invalid JSON body triggers centralized error handler (400)', async () => {
      const res = await request(app)
        .post('/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"brokenJson": ');
      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    test('CORS allows configured origin and blocks unknown origin', async () => {
      const allowed = await request(app).get('/api').set('Origin', 'http://localhost:5173');
      expect(allowed.statusCode).toBe(200);
      expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');

      const blocked = await request(app).get('/api').set('Origin', 'https://untrusted.example.com');
      expect(blocked.statusCode).toBe(403);
    });
  });

  describe('Authentication, Session & JWT Middleware', () => {
    test('Rejects protected routes without token or with invalid token', async () => {
      const noToken = await request(app).get('/tasks/getTask');
      expect(noToken.statusCode).toBe(401);

      const badToken = await request(app)
        .get('/tasks/getTask')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(badToken.statusCode).toBe(401);
    });

    test('Registers user safely without returning password hash, and prevents duplicates', async () => {
      const res = await request(app).post('/auth/register').send({
        name: 'Vignesh',
        email: 'Vignesh@Example.com',
        password: 'password123',
      });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.user.email).toBe('vignesh@example.com');
      expect(res.body.user.password).toBeUndefined();

      const dup = await request(app).post('/auth/register').send({
        name: 'Vignesh',
        email: 'vignesh@example.com',
        password: 'password123',
      });
      expect(dup.statusCode).toBe(400);
    });

    test('Logs in, sets cookie & returns token, supports /auth/me, /auth/users, and /auth/logout', async () => {
      await request(app).post('/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123',
      });
      await request(app).post('/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'password123',
      });

      const badLogin = await request(app).post('/auth/login').send({
        email: 'alice@example.com',
        password: 'wrongpassword',
      });
      expect(badLogin.statusCode).toBe(401);

      const goodLogin = await request(app).post('/auth/login').send({
        email: 'alice@example.com',
        password: 'password123',
      });
      expect(goodLogin.statusCode).toBe(200);
      expect(goodLogin.body.success).toBe(true);
      expect(goodLogin.body.token).toBeTruthy();
      expect(goodLogin.body.user.password).toBeUndefined();
      expect(goodLogin.headers['set-cookie']?.[0]).toContain('token=');

      const storedUser = await User.findOne({ email: 'alice@example.com' }).select('+password');
      expect(await bcrypt.compare('password123', storedUser.password)).toBe(true);

      const meRes = await request(app)
        .get('/auth/me')
        .set('Authorization', `Bearer ${goodLogin.body.token}`);
      expect(meRes.statusCode).toBe(200);
      expect(meRes.body.user.email).toBe('alice@example.com');
      expect(meRes.body.user.password).toBeUndefined();

      const usersRes = await request(app)
        .get('/auth/users')
        .set('Authorization', `Bearer ${goodLogin.body.token}`);
      expect(usersRes.statusCode).toBe(200);
      expect(usersRes.body.users.length).toBe(1);
      expect(usersRes.body.users[0].email).toBe('bob@example.com');

      const logoutRes = await request(app).post('/auth/logout');
      expect(logoutRes.statusCode).toBe(200);
      expect(logoutRes.body.success).toBe(true);
    });

    test('Allows protected routes with cookie or Bearer token', async () => {
      const cookieRes = await request(app)
        .get('/tasks/getTask')
        .set('Cookie', [`token=${tokenA}`]);
      expect(cookieRes.statusCode).toBe(200);
      expect(cookieRes.body.success).toBe(true);

      const bearerRes = await request(app)
        .get('/tasks/getTask')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(bearerRes.statusCode).toBe(200);
      expect(bearerRes.body.success).toBe(true);
    });
  });

  describe('Task CRUD & Ownership', () => {
    test('Creates, lists, fetches, updates, and deletes tasks with ownership isolation', async () => {
      const createRes = await request(app)
        .post('/tasks/create')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          title: 'Build API tests',
          description: 'Cover CRUD and ownership',
          priority: 'high',
          status: 'in-progress',
        });

      expect(createRes.statusCode).toBe(201);
      expect(createRes.body.data.title).toBe('Build API tests');
      const taskId = createRes.body.data._id;

      // User B cannot view, update, or delete User A's task
      const forbiddenGet = await request(app)
        .get(`/tasks/getTask/${taskId}`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(forbiddenGet.statusCode).toBe(404);

      const forbiddenPut = await request(app)
        .put(`/tasks/update/${taskId}`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ status: 'completed' });
      expect(forbiddenPut.statusCode).toBe(404);

      const forbiddenDel = await request(app)
        .delete(`/tasks/delete/${taskId}`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(forbiddenDel.statusCode).toBe(404);

      // User A fetches, updates, and deletes
      const getOne = await request(app)
        .get(`/tasks/getTask/${taskId}`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(getOne.statusCode).toBe(200);
      expect(getOne.body.data._id).toBe(taskId);

      const updateRes = await request(app)
        .put(`/tasks/update/${taskId}`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ status: 'completed' });
      expect(updateRes.statusCode).toBe(200);
      expect(updateRes.body.data.status).toBe('completed');

      const deleteRes = await request(app)
        .delete(`/tasks/delete/${taskId}`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(deleteRes.statusCode).toBe(200);
    });

    test('Validates task input and ObjectId format', async () => {
      const emptyTitle = await request(app)
        .post('/tasks/create')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ title: '   ' });
      expect(emptyTitle.statusCode).toBe(400);

      const badStatus = await request(app)
        .post('/tasks/create')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ title: 'Valid', status: 'invalid-status' });
      expect(badStatus.statusCode).toBe(400);

      const badId = await request(app)
        .get('/tasks/getTask/not-an-object-id')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(badId.statusCode).toBe(400);
    });
  });

  describe('File Upload Validation, Auth & Cloudinary Mock', () => {
    test('Rejects unauthenticated upload, missing file, invalid file type, and >2MB file', async () => {
      const unauth = await request(app).post('/api/upload');
      expect(unauth.statusCode).toBe(401);

      const missing = await request(app)
        .post('/api/upload')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(missing.statusCode).toBe(400);

      const badType = await request(app)
        .post('/api/upload')
        .set('Authorization', `Bearer ${tokenA}`)
        .attach('file', Buffer.from('not allowed'), {
          filename: 'malware.exe',
          contentType: 'application/x-msdownload',
        });
      expect(badType.statusCode).toBe(400);

      const tooLarge = await request(app)
        .post('/api/upload')
        .set('Authorization', `Bearer ${tokenA}`)
        .attach('file', Buffer.alloc(2 * 1024 * 1024 + 100), {
          filename: 'big.png',
          contentType: 'image/png',
        });
      expect(tooLarge.statusCode).toBe(400);
    });

    test('Accepts valid PNG upload and returns sanitized metadata', async () => {
      const valid = await request(app)
        .post('/api/upload')
        .set('Authorization', `Bearer ${tokenA}`)
        .attach('file', Buffer.from([0x89, 0x50, 0x4e, 0x47]), {
          filename: 'avatar.png',
          contentType: 'image/png',
        });

      expect(valid.statusCode).toBe(200);
      expect(valid.body.success).toBe(true);
      expect(valid.body.file.filename).toContain('avatar.png');
      createdUploadFiles.push(path.join(__dirname, '..', 'Upload', valid.body.file.filename));
    });

    test('Cloudinary upload streams buffer when configured and returns secure_url', async () => {
      process.env.CLOUDINARY_CLOUD_NAME = 'demo_cloud';
      process.env.CLOUDINARY_API_KEY = 'demo_key';
      process.env.CLOUDINARY_API_SECRET = 'demo_secret';

      mockUploadStream.mockImplementation((_opts, cb) => ({
        end: () => cb(null, { secure_url: 'https://res.cloudinary.com/demo/img.png', public_id: 'task-management/img' }),
      }));

      const res = await request(app)
        .post('/api/uploadcloud')
        .set('Authorization', `Bearer ${tokenA}`)
        .attach('file', Buffer.from([0x89, 0x50, 0x4e, 0x47]), {
          filename: 'cloud.png',
          contentType: 'image/png',
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.imageUrl).toBe('https://res.cloudinary.com/demo/img.png');
      expect(res.body.publicId).toBe('task-management/img');
    });
  });

  describe('AI Endpoint & Rate Limiter', () => {
    test('Validates empty/missing/long prompt, handles provider response & errors, enforces rate limit', async () => {
      const emptyRes = await request(app).post('/ai/ask').send({ prompt: '   ' });
      expect(emptyRes.statusCode).toBe(400);

      const longRes = await request(app).post('/ai/ask').send({ prompt: 'a'.repeat(2001) });
      expect(longRes.statusCode).toBe(400);

      mockChatCreate.mockResolvedValueOnce({
        choices: [{ message: { content: 'Hello from mocked AI' } }],
      });
      const okRes = await request(app).post('/ai/ask').send({ prompt: 'Say hello' });
      expect(okRes.statusCode).toBe(200);
      expect(okRes.body.answer).toBe('Hello from mocked AI');

      mockChatCreate.mockRejectedValueOnce(new Error('Provider down'));
      const errRes = await request(app).post('/ai/ask').send({ prompt: 'Trigger failure' });
      expect(errRes.statusCode).toBe(502);

      mockChatCreate.mockResolvedValue({
        choices: [{ message: { content: 'ok' } }],
      });
      let hitLimit = false;
      for (let i = 0; i < 6; i++) {
        const res = await request(app).post('/ai/ask').send({ prompt: `Ping ${i}` });
        if (res.statusCode === 429) {
          hitLimit = true;
          break;
        }
      }
      expect(hitLimit).toBe(true);
    });
  });

  describe('Socket.IO Chat & Messages Endpoint', () => {
    test('Authenticates socket connections, validates messages, saves & emits to receiver, and loads history', async () => {
      await User.create({ name: 'UserA', email: 'a@test.com', password: 'hash' });
      await User.create({ name: 'UserB', email: 'b@test.com', password: 'hash' });

      let authMiddlewareFn;
      let connectionFn;
      const roomEmits = [];
      const mockIo = {
        use: (fn) => {
          authMiddlewareFn = fn;
        },
        on: (event, fn) => {
          if (event === 'connection') connectionFn = fn;
        },
        to: (room) => ({
          emit: (event, payload) => roomEmits.push({ room, event, payload }),
        }),
      };

      initializeChatSocket(mockIo);

      // Unauthenticated socket rejected
      const unauthSocket = { handshake: { auth: {}, headers: {} }, request: { headers: {} } };
      let unauthErr;
      authMiddlewareFn(unauthSocket, (err) => {
        unauthErr = err;
      });
      expect(unauthErr).toBeInstanceOf(Error);

      // Authenticated socket accepted
      const socketHandlers = {};
      const joinedRooms = [];
      const authSocket = {
        handshake: { auth: { token: tokenA }, headers: {} },
        request: { headers: {} },
        join: (room) => joinedRooms.push(room),
        on: (event, fn) => {
          socketHandlers[event] = fn;
        },
      };

      let authErr;
      authMiddlewareFn(authSocket, (err) => {
        authErr = err;
      });
      expect(authErr).toBeUndefined();
      expect(authSocket.userId).toBe(userAId);

      connectionFn(authSocket);
      expect(joinedRooms).toContain(`user:${userAId}`);

      // Self-message rejected
      const selfAck = await new Promise((resolve) =>
        socketHandlers.chat_message({ receiverId: userAId, content: 'Hi me' }, resolve)
      );
      expect(selfAck.success).toBe(false);

      // Valid message saved & emitted
      const okAck = await new Promise((resolve) =>
        socketHandlers.chat_message({ receiverId: userBId, content: 'Hello User B' }, resolve)
      );
      expect(okAck.success).toBe(true);
      expect(okAck.message.content).toBe('Hello User B');
      expect(roomEmits).toEqual([
        {
          room: `user:${userBId}`,
          event: 'receive_msg',
          payload: expect.objectContaining({ content: 'Hello User B' }),
        },
      ]);

      // GET /messages/:userId returns conversation
      const historyRes = await request(app)
        .get(`/messages/${userBId}`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(historyRes.statusCode).toBe(200);
      expect(historyRes.body.messages.length).toBe(1);
      expect(historyRes.body.messages[0].content).toBe('Hello User B');
    });
  });

  describe('Centralized Error Middleware', () => {
    test('Maps Mongoose ValidationError, CastError, and duplicate key 11000 cleanly', () => {
      const makeRes = () => {
        const res = {};
        res.status = jest.fn().mockReturnValue(res);
        res.json = jest.fn().mockReturnValue(res);
        return res;
      };

      const res1 = makeRes();
      errorHandler({ name: 'ValidationError', errors: { title: { message: 'Title required' } } }, {}, res1, () => {});
      expect(res1.status).toHaveBeenCalledWith(400);

      const res2 = makeRes();
      errorHandler({ name: 'CastError', path: '_id', value: 'bad' }, {}, res2, () => {});
      expect(res2.status).toHaveBeenCalledWith(400);

      const res3 = makeRes();
      errorHandler({ code: 11000, keyPattern: { email: 1 } }, {}, res3, () => {});
      expect(res3.status).toHaveBeenCalledWith(409);
    });
  });
});

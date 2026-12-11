
const dns = require('node:dns');
const path = require('path');

// Load environment variables before application configuration
if (process.env.NODE_ENV !== 'test') {
  require('dotenv').config({
    path: path.join(__dirname, '.env'),
  });
}

// DNS configuration for MongoDB Atlas SRV resolution
// If your network blocks these DNS servers, use your network's DNS instead.
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (error) {
  console.warn('DNS configuration warning:', error.message);
}

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorMiddleware');
const { notFoundHandler } = require('./middleware/errorMiddleware');
const initializeChatSocket = require('./sockets/chatSocket');

const getAllowedOrigins = () => {
  const configured = [
    process.env.CLIENT_URL,
    ...(process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS.split(',')
      : []),
  ]
    .map((origin) => (origin || '').trim())
    .filter(Boolean);

  const defaults = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5173',
    'https://intership-work-repos.vercel.app'
  ];

  return Array.from(new Set([...defaults, ...configured]));
};

const createCorsOriginValidator = () => {
  const allowedOrigins = getAllowedOrigins();

  return (origin, callback) => {
    // Allow requests without an Origin header (Postman, server-to-server)
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    const error = new Error(
      `Origin ${origin} is not allowed by CORS`
    );

    error.statusCode = 403;
    return callback(error);
  };
};

// Initialize Express
const app = express();
const port = process.env.PORT || 3000;

// Security and middleware
const corsOptions = {
  origin: createCorsOriginValidator(),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
};

app.use(helmet());
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// API routes
app.use('/auth', require('./routes/authRounter'));
app.use('/tasks', require('./routes/Taskroutes'));
app.use('/ai', require('./routes/aiRounter'));
app.use('/api', require('./routes/uploadRounter'));
app.use('/messages', require('./routes/messageRoutes'));
app.use('/pdfs', require('./routes/pdfRoutes'));

// Root API health endpoint
app.get('/api', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'API is running',
  });
});

// Health endpoint
app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    database:
      require('mongoose').connection.readyState === 1
        ? 'connected'
        : 'disconnected',
  });
});

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// HTTP server
const server = http.createServer(app);

// Socket.IO configuration
const io = new Server(server, {
  cors: {
    origin: createCorsOriginValidator(),
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Initialize chat socket
initializeChatSocket(io);

// Start application only when executed directly
if (require.main === module) {
  const startServer = async () => {
    try {
      console.log('Connecting to MongoDB...');

      await connectDB();

      if (require('mongoose').connection.readyState !== 1) {
        throw new Error('MongoDB connection was not established');
      }

      server.listen(port, () => {
        console.log(`Server running on port ${port}`);
        console.log('MongoDB connected successfully');
        console.log('Socket.IO initialized successfully');
      });
    } catch (error) {
      console.error('Server startup failed:', error.message);
      process.exitCode = 1;
    }
  };

  startServer();
}

// Exports for testing
module.exports = app;
module.exports.server = server;
module.exports.io = io;
module.exports.getAllowedOrigins = getAllowedOrigins;

const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Message = require('../models/Message');
const User = require('../models/User');

const parseCookies = (cookieHeader = '') => {
  if (!cookieHeader) return {};
  return Object.fromEntries(
    cookieHeader
      .split(';')
      .map((item) => {
        const index = item.indexOf('=');
        if (index === -1) return ['', ''];
        const key = item.slice(0, index).trim();
        const value = item.slice(index + 1).trim();
        try {
          return [key, decodeURIComponent(value)];
        } catch {
          return [key, value];
        }
      })
      .filter(([key]) => key)
  );
};

const extractSocketToken = (socket) => {
  const authToken = socket.handshake?.auth?.token;
  if (typeof authToken === 'string' && authToken.trim()) {
    return authToken.replace(/^Bearer\s+/i, '').trim();
  }

  const authHeader = socket.handshake?.headers?.authorization;
  if (typeof authHeader === 'string' && /^Bearer\s+/i.test(authHeader)) {
    return authHeader.replace(/^Bearer\s+/i, '').trim();
  }

  const cookies = parseCookies(socket.request?.headers?.cookie || '');
  return cookies.token || null;
};

const initializeChatSocket = (io) => {
  io.use((socket, next) => {
    try {
      const token = extractSocketToken(socket);

      if (!token) {
        return next(new Error('Authentication required'));
      }

      if (!process.env.JWT_SECRET) {
        return next(new Error('Server authentication configuration error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!decoded || !decoded.id) {
        return next(new Error('Invalid user token'));
      }

      socket.userId = decoded.id;
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);

    socket.on('chat_message', async (data, cb) => {
      try {
        const { receiverId, content } = data || {};

        if (!receiverId || !mongoose.Types.ObjectId.isValid(receiverId)) {
          return cb?.({
            success: false,
            message: 'Invalid receiver ID',
          });
        }

        if (typeof content !== 'string' || !content.trim()) {
          return cb?.({
            success: false,
            message: 'Message cannot be empty',
          });
        }

        const trimmedContent = content.trim();
        if (trimmedContent.length > 2000) {
          return cb?.({
            success: false,
            message: 'Message cannot exceed 2000 characters',
          });
        }

        if (receiverId === socket.userId.toString()) {
          return cb?.({
            success: false,
            message: 'You cannot send a message to yourself',
          });
        }

        const receiverExists = await User.exists({ _id: receiverId });
        if (!receiverExists) {
          return cb?.({
            success: false,
            message: 'Receiver does not exist',
          });
        }

        const message = await Message.create({
          sender: socket.userId,
          receiver: receiverId,
          content: trimmedContent,
        });

        io.to(`user:${receiverId}`).emit('receive_msg', message);

        cb?.({
          success: true,
          message,
        });
      } catch (error) {
        if (process.env.NODE_ENV !== 'test') {
          console.error('Chat message error:', error.message);
        }
        cb?.({
          success: false,
          message: 'Failed to send message',
        });
      }
    });

    socket.on('error', (err) => {
      if (process.env.NODE_ENV !== 'test') {
        console.error('Socket error:', err?.message || err);
      }
    });

    socket.on('disconnect', () => {
      // Room memberships are cleaned up automatically by Socket.IO
    });
  });
};

module.exports = initializeChatSocket;

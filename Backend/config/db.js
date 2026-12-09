
const dns = require('node:dns');

// Fix Node.js DNS resolution for MongoDB Atlas
dns.setServers(['8.8.8.8', '1.1.1.1']);

const mongoose = require('mongoose');

const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;

  console.log('MongoDB URI exists:', Boolean(mongoUri));

  if (!mongoUri) {
    throw new Error('MongoDB URI is missing from .env');
  }

  const cleanUri = mongoUri.trim();

  if (
    !cleanUri.startsWith('mongodb://') &&
    !cleanUri.startsWith('mongodb+srv://')
  ) {
    throw new Error('Invalid MongoDB URI format');
  }

  try {
    console.log('Connecting to MongoDB Atlas...');

    const conn = await mongoose.connect(cleanUri, {
      serverSelectionTimeoutMS: 15000
    });

    console.log('MongoDB connected:', conn.connection.host);
    return conn;
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    throw error;
  }
};

module.exports = connectDB;

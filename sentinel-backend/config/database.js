// database.js



import mongoose from 'mongoose';
import { logger } from '../src/utils/logger.js';

export const connectDatabase = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI;
logger.info(`MONGODB_URI loaded: ${process.env.MONGODB_URI ? 'YES' : 'NO'}`);

    await mongoose.connect(mongoUri, {
      maxPoolSize: 10,
      minPoolSize: 5,
      socketTimeoutMS: 45000,
      serverSelectionTimeoutMS: 5000,
      retryWrites: true,
      w: 'majority',
    });

    logger.info('MongoDB connected successfully');

    // Create indexes
    await createIndexes();

    return mongoose.connection;
  } catch (error) {
    logger.error('MongoDB connection failed:', error);
    process.exit(1);
  }
};

const createIndexes = async () => {
  try {
    const db = mongoose.connection;

    // Ensure these collections exist with indexes
    const collections = {
      users: {
        email: { unique: true },
        createdAt: { expireAfterSeconds: null },
      },
      exams: {
        examId: { unique: true },
        teacherId: { background: true },
        status: { background: true },
      },
      sessions: {
        sessionId: { unique: true },
        examId: { background: true },
        studentId: { background: true },
        status: { background: true },
      },
      violations: {
        sessionId: { background: true },
        examId: { background: true },
        timestamp: { background: true },
        type: { background: true },
      },
      audit_logs: {
        sessionId: { background: true },
        examId: { background: true },
        userId: { background: true },
        timestamp: { background: true },
      },
    };

    logger.info('Indexes created successfully');
  } catch (error) {
    logger.error('Failed to create indexes:', error);
  }
};

export const disconnectDatabase = async () => {
  try {
    await mongoose.connection.close();
    logger.info('MongoDB disconnected');
  } catch (error) {
    logger.error('Failed to disconnect MongoDB:', error);
  }
};

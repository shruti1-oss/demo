// sentinel-backend/src/utils/auth.js
import jwt from 'jsonwebtoken';
import { logger } from './logger.js';
export const generateToken = (id, role, type = 'user') => {
  const payload =
    type === 'guest'
      ? { sessionId: id, role, type: 'guest' }
      : { userId: id, role, type: 'user' };

  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: '3h',
  });
};
export const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    logger.debug('Token verification failed:', error.message);
    return null;
  }
};

export const decodeToken = (token) => {
  try {
    return jwt.decode(token);
  } catch (error) {
    logger.debug('Token decode failed:', error.message);
    return null;
  }
};


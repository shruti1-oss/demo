// sentinel-backend/src/routes/auth.js

import express from 'express';
import User from '../models/User.js';
import Audit from '../models/Audit.js';
import Session from '../models/Session.js';
import Test from '../models/Test.js';
import { generateToken } from '../utils/auth.js';
import { authMiddleware } from '../middleware/auth.js';
import { logger } from '../utils/logger.js';
import crypto from 'crypto';

const router = express.Router();

// Register
router.post('/register', async (req, res) => {
  try {
    const { email, password, role, name } = req.body;

    // Validate input
    if (!email || !password || !role || !name) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    if (!['teacher', 'student'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    // Create user
    const user = new User({ email, password, role, name });
    await user.save();

    // Generate token
    const token = generateToken(user._id, user.role);

    // Log audit
    await Audit.create({
      userId: user._id,
      action: 'REGISTER',
      resource: `User/${user._id}`,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(201).json({
      message: 'Registration successful',
      token,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    logger.error('Register error:', error);
    res.status(500).json({ message: 'Registration failed' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password required' });
    }

    // Find user with password field
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'User account is inactive' });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate token
    const token = generateToken(user._id, user.role);

    // Log audit
    await Audit.create({
      userId: user._id,
      action: 'LOGIN',
      resource: `User/${user._id}`,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({
      message: 'Login successful',
      token,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({ message: 'Login failed' });
  }
});

// Get current user
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user.toSafeJSON());
  } catch (error) {
    logger.error('Get user error:', error);
    res.status(500).json({ message: 'Failed to fetch user' });
  }
});

// Logout
router.post('/logout', authMiddleware, async (req, res) => {
  try {
    // Log audit
    await Audit.create({
      userId: req.user.userId,
      action: 'LOGOUT',
      resource: `User/${req.user.userId}`,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({ message: 'Logout successful' });
  } catch (error) {
    logger.error('Logout error:', error);
    res.status(500).json({ message: 'Logout failed' });
  }
});

// Student join test without authentication
router.post('/student-join', async (req, res) => {
  try {
    const { testId, name, prn } = req.body;

    // Validate input
    if (!testId || !name || !prn) {
      return res.status(400).json({ message: 'Test ID, name, and PRN are required' });
    }

    // Find test by testId (test code/ID string, not MongoDB _id)
    const test = await Test.findOne({ testId }) || await Test.findById(testId);
    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    // Create a guest session (without userId reference)
    const sessionId = crypto.randomBytes(16).toString('hex');
    const session = new Session({
      testId: test._id,
      studentId: null, // No authenticated user
      sessionId,
      isActive: true,
      status: 'JOINED',
      ipAddress: req.ip || '0.0.0.0',
      userAgent: req.get('user-agent') || '',
      studentName: name,
      studentPRN: prn,
    });

    await session.save();

    // Create a guest token (JWT) that encodes the sessionId so middleware can authenticate
    // Reuse existing generateToken to sign the sessionId as userId for simplicity
  const guestToken = generateToken(session.sessionId, 'student', 'guest');

    // Attach guest info to response
    res.status(201).json({
      message: 'Successfully joined test',
      sessionId,
      guestToken,
      testId: test._id,
      student: {
        name,
        prn,
        sessionId,
      },
    });
  } catch (error) {
    logger.error('Student join error:', error);
    res.status(500).json({ message: 'Failed to join test' });
  }
});

export default router;

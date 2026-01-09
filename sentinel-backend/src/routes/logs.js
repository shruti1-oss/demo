import express from 'express';
import mongoose from 'mongoose';
import Log from '../models/Log.js';
import Session from '../models/Session.js';
import Test from '../models/Test.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';
import { logger } from '../utils/logger.js';

const router = express.Router();

// Submit log (from extension)
router.post('/', authMiddleware, roleMiddleware('student'), async (req, res) => {
  try {
    const { sessionId, eventType, severity, details, metadata } = req.body;

    if (!sessionId || !eventType) {
      return res.status(400).json({ message: 'sessionId and eventType are required' });
    }

    // Find session
    const session = await Session.findOne({ sessionId });
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Verify ownership: allow if authenticated student user OR guest token encoding sessionId
    const isStudentOwner = session.studentId && session.studentId.toString() === req.user.userId;
    const isGuestSession = req.user.isGuest && req.user.sessionId === session.sessionId;
    if (!isStudentOwner && !isGuestSession) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Create log
    const log = new Log({
      testId: session.testId,
      sessionId: session._id,
      studentId: session.studentId || undefined,
      eventType,
      severity: severity || 'LOW',
      details: details || {},
      metadata: Object.assign({}, metadata || {}, {
        guestName: session.studentName || undefined,
        guestPRN: session.studentPRN || undefined,
      }),
      timestamp: new Date(),
    });

    await log.save();

    // Update session violation count
    session.violationCount += 1;

    // Calculate risk score impact based on severity
    const severityScores = { LOW: 5, MEDIUM: 15, HIGH: 25, CRITICAL: 40 };
    const scoreImpact = severityScores[severity] || 5;
    session.riskScore = Math.min(100, session.riskScore + scoreImpact);

    await session.save();

    res.status(201).json({
      message: 'Log recorded',
      log,
    });
  } catch (error) {
    logger.error('Submit log error:', error);
    res.status(500).json({ message: 'Failed to record log' });
  }
});

// Get logs for session (teacher)
router.get('/session/:sessionId', authMiddleware, async (req, res) => {
  try {
    const session = await Session.findOne({ sessionId: req.params.sessionId });

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Verify authorization (teacher only)
    const test = await Test.findById(session.testId);
    if (test.teacherId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const logs = await Log.find({ sessionId: session._id })
      .sort({ timestamp: 1 })
      .limit(1000);

    res.json(logs);
  } catch (error) {
    logger.error('Get session logs error:', error);
    res.status(500).json({ message: 'Failed to fetch logs' });
  }
});

// Get logs for test (teacher)
router.get('/test/:testId', authMiddleware, roleMiddleware('teacher'), async (req, res) => {
  try {
    const test = await Test.findById(req.params.testId);

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    if (test.teacherId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const logs = await Log.find({ testId: test._id })
      .sort({ timestamp: -1 })
      .limit(5000);

    res.json(logs);
  } catch (error) {
    logger.error('Get test logs error:', error);
    res.status(500).json({ message: 'Failed to fetch logs' });
  }
});

export default router;

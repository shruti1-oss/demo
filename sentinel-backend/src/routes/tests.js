// sentinel-backend/src/routes/tests.js
import express from 'express';
import mongoose from 'mongoose';
import Test from '../models/Test.js';
import Session from '../models/Session.js';
import Log from '../models/Log.js';
import Report from '../models/Report.js';
import Audit from '../models/Audit.js';
import User from '../models/User.js';
import { generateSessionId } from '../utils/helpers.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';
import { logger } from '../utils/logger.js';

const router = express.Router();

// Create test
router.post('/', authMiddleware, roleMiddleware('teacher'), async (req, res) => {
  try {
    const { title, description, duration, settings } = req.body;

    // Validate input
    if (!title || !duration) {
      return res.status(400).json({ message: 'Title and duration are required' });
    }

    if (duration < 1 || duration > 480) {
      return res.status(400).json({ message: 'Duration must be between 1 and 480 minutes' });
    }

    // Generate unique test ID
    let testId;
    let isUnique = false;
    while (!isUnique) {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      testId = '';
      for (let i = 0; i < 6; i++) {
        testId += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      const existing = await Test.findOne({ testId });
      isUnique = !existing;
    }

    const test = new Test({
      testId,
      teacherId: req.user.userId,
      title,
      description,
      duration,
      settings: settings || {},
    });

    await test.save();

    // Log audit
    await Audit.create({
      userId: req.user.userId,
      action: 'CREATE_TEST',
      resource: `Test/${test._id}`,
      details: { testId, title },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(201).json({
      message: 'Test created successfully',
      test,
    });
  } catch (error) {
    logger.error('Create test error:', error);
    res.status(500).json({ message: 'Failed to create test' });
  }
});

// Get tests for teacher
router.get('/', authMiddleware, roleMiddleware('teacher'), async (req, res) => {
  try {
    const tests = await Test.find({ teacherId: req.user.userId })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json(tests);
  } catch (error) {
    logger.error('Get tests error:', error);
    res.status(500).json({ message: 'Failed to fetch tests' });
  }
});

// Get single test
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    // Check authorization
    if (test.teacherId.toString() !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view this test' });
    }

    res.json(test);
  } catch (error) {
    logger.error('Get test error:', error);
    res.status(500).json({ message: 'Failed to fetch test' });
  }
});

// Join test (student)
router.post('/:testId/join', authMiddleware, roleMiddleware('student'), async (req, res) => {
  try {
    const test = await Test.findOne({ testId: req.params.testId });

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    if (test.status !== 'ACTIVE') {
      return res.status(400).json({ message: 'Test is not active' });
    }

    // Check if already joined
    const existingSession = await Session.findOne({
      testId: test._id,
      studentId: req.user.userId,
      status: { $in: ['JOINED', 'IN_PROGRESS'] },
    });

    if (existingSession) {
      return res.status(400).json({ message: 'Already joined this test' });
    }

    // Create session
    const sessionId = generateSessionId();
    const session = new Session({
      testId: test._id,
      studentId: req.user.userId,
      sessionId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    await session.save();

    // Increment active sessions
    test.activeSessions += 1;
    test.totalStudents += 1;
    await test.save();

    res.status(201).json({
      message: 'Joined test successfully',
      session,
      testDetails: {
        title: test.title,
        duration: test.duration,
        settings: test.settings,
      },
    });
  } catch (error) {
    logger.error('Join test error:', error);
    res.status(500).json({ message: 'Failed to join test' });
  }
});

// Start exam (student)
router.post('/session/:sessionId/start', authMiddleware, async (req, res) => {
  try {
    const session = await Session.findOne({ sessionId: req.params.sessionId });

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Allow action if the token represents the actual student user OR a guest token encoding the sessionId
  const isAuthenticatedStudent =
  session.studentId &&
  !req.user.isGuest &&
  session.studentId.toString() === req.user.userId;

const isGuestStudent =
  req.user.isGuest &&
  req.user.sessionId === session.sessionId;

if (!isAuthenticatedStudent && !isGuestStudent) {
  return res.status(403).json({ message: 'Not authorized' });
}

    if (session.status !== 'JOINED') {
      return res.status(400).json({ message: 'Session already started' });
    }

    session.startedAt = new Date();
    session.isActive = true;
    session.status = 'IN_PROGRESS';
    await session.save();

    // Log start event
    const test = await Test.findById(session.testId);
    await Log.create({
      testId: session.testId,
      sessionId: session._id,
      studentId: session.studentId || undefined,
      eventType: 'TEST_START',
      severity: 'LOW',
      timestamp: new Date(),
      metadata: {
        guestName: session.studentName || undefined,
        guestPRN: session.studentPRN || undefined,
      },
    });

    res.json({
      message: 'Exam started',
      session,
    });
  } catch (error) {
    logger.error('Start exam error:', error);
    res.status(500).json({ message: 'Failed to start exam' });
  }
});

// End exam (student)
router.post('/session/:sessionId/end', authMiddleware, async (req, res) => {
  try {
    const session = await Session.findOne({ sessionId: req.params.sessionId });

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Allow action if the token represents the actual student user OR a guest token encoding the sessionId
   const isAuthenticatedStudentEnd =
  session.studentId &&
  !req.user.isGuest &&
  session.studentId.toString() === req.user.userId;

const isGuestStudentEnd =
  req.user.isGuest &&
  req.user.sessionId === session.sessionId;

if (!isAuthenticatedStudentEnd && !isGuestStudentEnd) {
  return res.status(403).json({ message: 'Not authorized' });
}


    session.endedAt = new Date();
    session.isActive = false;
    session.status = 'COMPLETED';
    await session.save();

    // Log end event
    await Log.create({
      testId: session.testId,
      sessionId: session._id,
      studentId: session.studentId || undefined,
      eventType: 'TEST_END',
      severity: 'LOW',
      timestamp: new Date(),
      metadata: {
        guestName: session.studentName || undefined,
        guestPRN: session.studentPRN || undefined,
      },
    });

    // Decrement active sessions
    const test = await Test.findById(session.testId);
    if (test) {
      test.activeSessions = Math.max(0, test.activeSessions - 1);
      await test.save();
    }

    res.json({
      message: 'Exam ended',
      session,
    });
  } catch (error) {
    logger.error('End exam error:', error);
    res.status(500).json({ message: 'Failed to end exam' });
  }
});

// Start test (teacher)
router.post('/:id/start', authMiddleware, roleMiddleware('teacher'), async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    if (test.teacherId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (test.status !== 'CREATED') {
      return res.status(400).json({ message: 'Test already started or ended' });
    }

    test.status = 'ACTIVE';
    test.startTime = new Date();
    await test.save();

    // Log audit
    await Audit.create({
      userId: req.user.userId,
      action: 'START_TEST',
      resource: `Test/${test._id}`,
      details: { testId: test.testId },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({
      message: 'Test started',
      test,
    });
  } catch (error) {
    logger.error('Start test error:', error);
    res.status(500).json({ message: 'Failed to start test' });
  }
});

// End test (teacher)
router.post('/:id/end', authMiddleware, roleMiddleware('teacher'), async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    if (test.teacherId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (test.status !== 'ACTIVE') {
      return res.status(400).json({ message: 'Test is not active' });
    }

    test.status = 'ENDED';
    test.endTime = new Date();
    await test.save();

    // End all active sessions
    await Session.updateMany(
      { testId: test._id, isActive: true },
      {
        isActive: false,
        status: 'COMPLETED',
        endedAt: new Date(),
      }
    );

    // Log audit
    await Audit.create({
      userId: req.user.userId,
      action: 'END_TEST',
      resource: `Test/${test._id}`,
      details: { testId: test.testId },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({
      message: 'Test ended',
      test,
    });
  } catch (error) {
    logger.error('End test error:', error);
    res.status(500).json({ message: 'Failed to end test' });
  }
});

// Get test statistics
router.get('/:id/stats', authMiddleware, async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    if (test.teacherId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const sessions = await Session.find({ testId: test._id });
    const logs = await Log.find({ testId: test._id });
    const reports = await Report.find({ testId: test._id });

    const stats = {
      totalSessions: sessions.length,
      activeSessions: sessions.filter(s => s.isActive).length,
      completedSessions: sessions.filter(s => s.status === 'COMPLETED').length,
      totalViolations: logs.length,
      violationsByType: {},
      highRiskStudents: sessions
        .filter(s => s.riskScore >= 70)
        .sort((a, b) => b.riskScore - a.riskScore)
        .slice(0, 10),
      reportsGenerated: reports.length,
    };

    // Count violations by type
    logs.forEach(log => {
      stats.violationsByType[log.eventType] = (stats.violationsByType[log.eventType] || 0) + 1;
    });

    res.json(stats);
  } catch (error) {
    logger.error('Get stats error:', error);
    res.status(500).json({ message: 'Failed to fetch stats' });
  }
});

// Get test sessions (for live monitoring)
router.get('/:id/sessions', authMiddleware, async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    if (test.teacherId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const sessions = await Session.find({ testId: test._id })
      .sort({ joinedAt: -1 })
      .limit(100);

    const sessionsWithDetails = await Promise.all(
      sessions.map(async (session) => {
        const logs = await Log.find({ sessionId: session._id });
        const violations = logs.filter(log => log.severity !== 'LOW');
        
        return {
          _id: session._id,
          sessionId: session.sessionId,
          studentName: session.studentName,
          studentPRN: session.studentPRN,
          status: session.status,
          isActive: session.isActive,
          joinedAt: session.joinedAt,
          startedAt: session.startedAt,
          endedAt: session.endedAt,
          violationCount: logs.length,
          highSeverityViolations: violations.length,
          riskScore: session.riskScore,
          violationsByType: logs.reduce((acc, log) => {
            acc[log.eventType] = (acc[log.eventType] || 0) + 1;
            return acc;
          }, {}),
        };
      })
    );

    res.json(sessionsWithDetails);
  } catch (error) {
    logger.error('Get sessions error:', error);
    res.status(500).json({ message: 'Failed to fetch sessions' });
  }
});

export default router;

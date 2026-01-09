// handler.js

import Log from '../models/Log.js';
import Session from '../models/Session.js';
import Test from '../models/Test.js';
import { logger } from '../utils/logger.js';

const activeSessions = new Map();

export const initializeWebSocket = (io) => {
  io.on('connection', (socket) => {
    logger.info(`WebSocket connected: ${socket.id}`);

    // Student joins exam monitoring
    socket.on('join-exam', async (data) => {
      try {
        const { sessionId, studentId } = data;

        // Verify session exists
        const session = await Session.findOne({ sessionId });
        if (!session) {
          socket.emit('error', { message: 'Session not found' });
          return;
        }

        // Store session info
        activeSessions.set(socket.id, {
          sessionId,
          studentId,
          testId: session.testId,
          socketId: socket.id,
        });

        // Join room for this exam
        socket.join(`exam-${session.testId}`);
        socket.join(`session-${sessionId}`);

        logger.info(`Student ${studentId} joined exam monitoring`);

        // Notify teacher
        io.to(`exam-${session.testId}`).emit('student-connected', {
          sessionId,
          studentId,
        });

        socket.emit('connected', { message: 'Connected to exam monitoring' });
      } catch (error) {
        logger.error('Join exam error:', error);
        socket.emit('error', { message: 'Failed to join exam' });
      }
    });

    // Receive activity log from student
    socket.on('log-event', async (data) => {
      try {
        const sessionData = activeSessions.get(socket.id);
        if (!sessionData) {
          socket.emit('error', { message: 'Session not found' });
          return;
        }

        const { eventType, severity, details, metadata } = data;

        // Save log to database
        const log = new Log({
          testId: sessionData.testId,
          sessionId: await Session.findOne({ sessionId: sessionData.sessionId }).then(s => s._id),
          studentId: sessionData.studentId,
          eventType,
          severity: severity || 'LOW',
          details: details || {},
          metadata: metadata || {},
          timestamp: new Date(),
        });

        await log.save();

        // Update session risk score
        const session = await Session.findOne({ sessionId: sessionData.sessionId });
        const severityScores = { LOW: 5, MEDIUM: 15, HIGH: 25, CRITICAL: 40 };
        const scoreImpact = severityScores[severity] || 5;
        session.riskScore = Math.min(100, session.riskScore + scoreImpact);
        session.violationCount += 1;
        await session.save();

        // Broadcast to teacher dashboard
        io.to(`exam-${sessionData.testId}`).emit('activity-update', {
          sessionId: sessionData.sessionId,
          studentId: sessionData.studentId,
          eventType,
          severity,
          timestamp: new Date(),
          riskScore: session.riskScore,
        });

        logger.debug(`Event logged: ${eventType} for session ${sessionData.sessionId}`);
      } catch (error) {
        logger.error('Log event error:', error);
        socket.emit('error', { message: 'Failed to log event' });
      }
    });

    // Heartbeat to keep connection alive
    socket.on('heartbeat', (data) => {
      const sessionData = activeSessions.get(socket.id);
      if (sessionData) {
        Session.updateOne({ sessionId: sessionData.sessionId }, { lastHeartbeat: new Date() });
      }
      socket.emit('heartbeat-ack');
    });

    // Teacher subscribes to exam updates
    socket.on('subscribe-to-exam', (data) => {
      const { testId, teacherId } = data;
      socket.join(`exam-${testId}`);
      socket.join(`teacher-${teacherId}`);
      logger.info(`Teacher ${teacherId} subscribed to exam ${testId}`);
    });

    // Disconnect handler
    socket.on('disconnect', async () => {
      try {
        const sessionData = activeSessions.get(socket.id);
        if (sessionData) {
          // Mark session as inactive if student disconnects
          const session = await Session.findOne({ sessionId: sessionData.sessionId });
          if (session && session.isActive) {
            session.isActive = false;
            session.status = 'ABANDONED';
            session.endedAt = new Date();
            await session.save();

            // Notify teacher
            io.to(`exam-${sessionData.testId}`).emit('student-disconnected', {
              sessionId: sessionData.sessionId,
              studentId: sessionData.studentId,
            });
          }

          activeSessions.delete(socket.id);
        }

        logger.info(`WebSocket disconnected: ${socket.id}`);
      } catch (error) {
        logger.error('Disconnect error:', error);
      }
    });

    // Request live session data
    socket.on('request-session-data', async (data) => {
      try {
        const { sessionId } = data;
        const session = await Session.findOne({ sessionId })
          .populate('studentId', 'name email');

        if (session) {
          socket.emit('session-data', session);
        }
      } catch (error) {
        logger.error('Request session data error:', error);
      }
    });

    // Error handler
    socket.on('error', (error) => {
      logger.error('Socket error:', error);
    });
  });

  return io;
};

// Utility function to broadcast to exam
export const broadcastToExam = (io, testId, event, data) => {
  io.to(`exam-${testId}`).emit(event, data);
};

// Utility function to broadcast to teacher
export const broadcastToTeacher = (io, teacherId, event, data) => {
  io.to(`teacher-${teacherId}`).emit(event, data);
};

import express from 'express';
import Report from '../models/Report.js';
import Session from '../models/Session.js';
import Test from '../models/Test.js';
import Log from '../models/Log.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';
import { generateAIReport } from '../services/reportGenerator.js';
import { logger } from '../utils/logger.js';
import { GoogleGenerativeAI } from '@google/generative-ai';

const router = express.Router();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Generate AI report for a session (teacher initiated)
router.post('/generate', authMiddleware, roleMiddleware('teacher'), async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({ message: 'sessionId is required' });
    }

    const session = await Session.findOne({ sessionId });
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Verify authorization
    const test = await Test.findById(session.testId);
    if (test.teacherId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Check if report already exists
    const existingReport = await Report.findOne({ sessionId: session._id });
    if (existingReport) {
      return res.json(existingReport);
    }

    // Fetch all logs for this session
    const logs = await Log.find({ sessionId: session._id });

    // Generate AI report
    const report = await generateAIReport(test._id, session, logs);

    res.status(201).json({
      message: 'Report generated successfully',
      report,
    });
  } catch (error) {
    logger.error('Generate report error:', error);
    res.status(500).json({ message: 'Failed to generate report' });
  }
});

// Get report for session
router.get('/session/:sessionId', authMiddleware, async (req, res) => {
  try {
    const session = await Session.findOne({ sessionId: req.params.sessionId });

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Authorization check
    const test = await Test.findById(session.testId);
    if (test.teacherId.toString() !== req.user.userId && session.studentId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const report = await Report.findOne({ sessionId: session._id }).populate([
      { path: 'studentId', select: 'name email' },
      { path: 'testId', select: 'testId title' },
    ]);

    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    // Log view for teacher only
    if (test.teacherId.toString() === req.user.userId) {
      const viewed = report.viewedBy.find(v => v.userId.toString() === req.user.userId);
      if (!viewed) {
        report.viewedBy.push({
          userId: req.user.userId,
          viewedAt: new Date(),
        });
        await report.save();
      }
    }

    res.json(report);
  } catch (error) {
    logger.error('Get report error:', error);
    res.status(500).json({ message: 'Failed to fetch report' });
  }
});

// Get all reports for test (teacher)
router.get('/test/:testId', authMiddleware, roleMiddleware('teacher'), async (req, res) => {
  try {
    const test = await Test.findById(req.params.testId);

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    if (test.teacherId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const reports = await Report.find({ testId: test._id })
      .populate([
        { path: 'studentId', select: 'name email' },
        { path: 'sessionId', select: 'sessionId startedAt endedAt' },
      ])
      .sort({ generatedAt: -1 });

    res.json(reports);
  } catch (error) {
    logger.error('Get test reports error:', error);
    res.status(500).json({ message: 'Failed to fetch reports' });
  }
});

// Get report statistics
router.get('/stats/:testId', authMiddleware, roleMiddleware('teacher'), async (req, res) => {
  try {
    const test = await Test.findById(req.params.testId);

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    if (test.teacherId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const reports = await Report.find({ testId: test._id });

    const stats = {
      totalReports: reports.length,
      averageRiskScore: reports.length > 0 ? 
        reports.reduce((sum, r) => sum + r.riskScore, 0) / reports.length : 0,
      riskDistribution: {
        LOW: reports.filter(r => r.riskLevel === 'LOW').length,
        MEDIUM: reports.filter(r => r.riskLevel === 'MEDIUM').length,
        HIGH: reports.filter(r => r.riskLevel === 'HIGH').length,
        CRITICAL: reports.filter(r => r.riskLevel === 'CRITICAL').length,
      },
    };

    res.json(stats);
  } catch (error) {
    logger.error('Get report stats error:', error);
    res.status(500).json({ message: 'Failed to fetch report statistics' });
  }
});

export default router;

// Generate comprehensive test report with Gemini analysis
router.post('/test/:testId/analyze', authMiddleware, roleMiddleware('teacher'), async (req, res) => {
  try {
    const test = await Test.findById(req.params.testId);

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    if (test.teacherId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Fetch all sessions and logs for this test
    const sessions = await Session.find({ testId: test._id });
    const logs = await Log.find({ testId: test._id }).sort({ timestamp: -1 });

    // Prepare data for Gemini analysis
    const reportData = {
      testTitle: test.title,
      testId: test.testId,
      totalStudents: sessions.length,
      activeSessions: sessions.filter(s => s.isActive).length,
      completedSessions: sessions.filter(s => s.status === 'COMPLETED').length,
      totalViolations: logs.length,
      highRiskStudents: sessions
        .filter(s => s.riskScore >= 70)
        .map(s => ({
          name: s.studentName,
          prn: s.studentPRN,
          riskScore: s.riskScore,
          violations: logs.filter(l => l.sessionId.toString() === s._id.toString()).length,
        }))
        .sort((a, b) => b.riskScore - a.riskScore),
      violationsSummary: logs.reduce((acc, log) => {
        acc[log.eventType] = (acc[log.eventType] || 0) + 1;
        return acc;
      }, {}),
      sessions: sessions.map(s => {
        const sessionLogs = logs.filter(l => l.sessionId.toString() === s._id.toString());
        return {
          name: s.studentName,
          prn: s.studentPRN,
          status: s.status,
          joinedAt: s.joinedAt,
          startedAt: s.startedAt,
          endedAt: s.endedAt,
          violationCount: sessionLogs.length,
          riskScore: s.riskScore,
          violations: sessionLogs.map(log => ({
            type: log.eventType,
            severity: log.severity,
            timestamp: log.timestamp,
          })),
        };
      }),
    };

    // Use Gemini to generate analysis
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    const prompt = `
Analyze the following exam proctoring report and provide a comprehensive assessment including:
1. Overall integrity assessment of the exam
2. Summary of violations per student
3. Identification of suspicious patterns
4. Risk assessment for each high-risk student
5. Specific recommendations for future exams
6. Whether any students should be flagged for further review

Report Data:
${JSON.stringify(reportData, null, 2)}

Please format the response in a clear, professional manner suitable for a teacher report. Use markdown formatting for better readability.
    `;

    const result = await model.generateContent(prompt);
    const aiAnalysis = result.response.text();

    // Create report object
    const report = {
      testId: test._id,
      generatedAt: new Date(),
      reportData,
      aiAnalysis,
      summary: {
        testTitle: reportData.testTitle,
        totalStudents: reportData.totalStudents,
        totalViolations: reportData.totalViolations,
        highRiskCount: reportData.highRiskStudents.length,
      },
    };

    res.json({
      message: 'Report generated successfully',
      report,
    });
  } catch (error) {
    logger.error('Report generation error:', error);
    res.status(500).json({ message: 'Failed to generate report' });
  }
});

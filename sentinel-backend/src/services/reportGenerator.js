import Report from '../models/Report.js';
import { logger } from '../utils/logger.js';

export const generateAIReport = async (testId, session, logs) => {
  try {
    // Aggregate statistics
    const stats = {
      totalViolations: logs.length,
      tabSwitches: logs.filter(l => l.eventType === 'TAB_SWITCH').length,
      windowBlurs: logs.filter(l => l.eventType === 'WINDOW_BLUR').length,
      faceDetectionIssues: logs.filter(l => 
        ['NO_FACE', 'MULTIPLE_FACES', 'FACE_NOT_VISIBLE'].includes(l.eventType)
      ).length,
      copyPasteAttempts: logs.filter(l => 
        ['COPY', 'PASTE'].includes(l.eventType)
      ).length,
    };

    // Identify suspicious behaviors
    const suspiciousBehaviors = [];
    
    if (stats.tabSwitches > 3) {
      suspiciousBehaviors.push({
        behavior: 'Frequent Tab Switching',
        count: stats.tabSwitches,
        severity: 'MEDIUM',
        description: `Student switched tabs ${stats.tabSwitches} times during the exam`,
      });
    }

    if (stats.windowBlurs > 5) {
      suspiciousBehaviors.push({
        behavior: 'Frequent Window Blur',
        count: stats.windowBlurs,
        severity: 'HIGH',
        description: `Window lost focus ${stats.windowBlurs} times`,
      });
    }

    if (stats.faceDetectionIssues > 2) {
      suspiciousBehaviors.push({
        behavior: 'Face Detection Issues',
        count: stats.faceDetectionIssues,
        severity: 'CRITICAL',
        description: `Face was not visible or not detected ${stats.faceDetectionIssues} times`,
      });
    }

    if (stats.copyPasteAttempts > 0) {
      suspiciousBehaviors.push({
        behavior: 'Copy/Paste Activity',
        count: stats.copyPasteAttempts,
        severity: 'HIGH',
        description: `Attempted to copy/paste ${stats.copyPasteAttempts} times`,
      });
    }

    // Calculate risk score
    let riskScore = 0;
    riskScore += Math.min(20, stats.tabSwitches * 3);
    riskScore += Math.min(25, stats.windowBlurs * 4);
    riskScore += Math.min(40, stats.faceDetectionIssues * 15);
    riskScore += Math.min(30, stats.copyPasteAttempts * 20);
    riskScore = Math.min(100, Math.round(riskScore));

    // Determine risk level
    let riskLevel = 'LOW';
    if (riskScore >= 75) riskLevel = 'CRITICAL';
    else if (riskScore >= 50) riskLevel = 'HIGH';
    else if (riskScore >= 25) riskLevel = 'MEDIUM';

    // Generate summary
    const summary = generateSummary(stats, suspiciousBehaviors, riskLevel);

    // Generate AI analysis
    const aiAnalysis = {
      rawAnalysis: generateDetailedAnalysis(stats, suspiciousBehaviors),
      patterns: identifyPatterns(logs),
      recommendations: generateRecommendations(riskLevel, suspiciousBehaviors),
    };

    // Get flagged logs
    const flaggedLogs = logs
      .filter(l => ['HIGH', 'CRITICAL'].includes(l.severity))
      .map(l => l._id);

    // Create report
    const report = new Report({
      testId,
      sessionId: session._id,
      studentId: session.studentId,
      riskScore,
      riskLevel,
      summary,
      suspiciousBehaviors,
      flaggedLogs,
      aiAnalysis,
      statistics: stats,
      generatedAt: new Date(),
    });

    await report.save();

    // Update session with report link
    session.riskScore = riskScore;
    await session.save();

    return report;
  } catch (error) {
    logger.error('AI report generation error:', error);
    throw error;
  }
};

function generateSummary(stats, behaviors, riskLevel) {
  const behaviorList = behaviors.length > 0 
    ? behaviors.map(b => b.behavior).join(', ')
    : 'No suspicious behaviors detected';

  return `Student exam session shows ${riskLevel} risk level. Detected ${stats.totalViolations} total violations including: ${behaviorList}. ${
    stats.faceDetectionIssues > 0 
      ? 'Face detection issues were detected, which is concerning for proctoring compliance.' 
      : 'Face detection was consistent throughout the exam.'
  }`;
}

function generateDetailedAnalysis(stats, behaviors, riskLevel) {
  let analysis = `Detailed Analysis Report:\n\n`;
  analysis += `Total Violations Recorded: ${stats.totalViolations}\n`;
  analysis += `- Tab Switches: ${stats.tabSwitches}\n`;
  analysis += `- Window Blur Events: ${stats.windowBlurs}\n`;
  analysis += `- Face Detection Issues: ${stats.faceDetectionIssues}\n`;
  analysis += `- Copy/Paste Attempts: ${stats.copyPasteAttempts}\n\n`;

  if (behaviors.length > 0) {
    analysis += `Suspicious Behaviors Detected:\n`;
    behaviors.forEach(b => {
      analysis += `- ${b.behavior} (${b.severity}): ${b.description}\n`;
    });
  } else {
    analysis += `No suspicious behaviors detected.\n`;
  }

  analysis += `\nOverall Assessment: ${riskLevel} risk exam session.`;
  return analysis;
}

function identifyPatterns(logs) {
  const patterns = [];

  // Check for clustering of violations
  const sortedLogs = logs.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  let consecutiveViolations = 1;

  for (let i = 1; i < sortedLogs.length; i++) {
    const timeDiff = new Date(sortedLogs[i].timestamp) - new Date(sortedLogs[i - 1].timestamp);
    if (timeDiff < 30000) { // 30 seconds
      consecutiveViolations++;
    } else {
      if (consecutiveViolations >= 3) {
        patterns.push(`Cluster of ${consecutiveViolations} violations within 30 seconds`);
      }
      consecutiveViolations = 1;
    }
  }

  // Check for specific behavior patterns
  const eventTypes = sortedLogs.map(l => l.eventType);
  if (eventTypes.filter(e => e === 'TAB_SWITCH').length > 5) {
    patterns.push('Pattern: Excessive tab switching activity');
  }

  if (eventTypes.filter(e => e === 'WINDOW_BLUR').length > 5) {
    patterns.push('Pattern: Frequent loss of window focus');
  }

  return patterns.length > 0 ? patterns : ['No suspicious patterns detected'];
}

function generateRecommendations(riskLevel, behaviors) {
  const recommendations = [];

  if (riskLevel === 'CRITICAL') {
    recommendations.push('Investigate this exam session immediately for potential cheating');
    recommendations.push('Consider invalidating the exam result');
  } else if (riskLevel === 'HIGH') {
    recommendations.push('Review the exam session carefully for cheating indicators');
    recommendations.push('Interview the student regarding suspicious activity');
  }

  behaviors.forEach(b => {
    if (b.behavior === 'Face Detection Issues') {
      recommendations.push('Verify student identity through alternative methods');
    }
    if (b.behavior === 'Copy/Paste Activity') {
      recommendations.push('Review exam content to ensure student could not have copy-pasted answers');
    }
    if (b.behavior === 'Frequent Tab Switching') {
      recommendations.push('Check if legitimate resources were required for the exam');
    }
  });

  if (recommendations.length === 0) {
    recommendations.push('No action needed - exam session appears legitimate');
  }

  return recommendations;
}

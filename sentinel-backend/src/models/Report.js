import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    testId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Test',
      required: true,
      index: true,
    },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      required: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    riskScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    riskLevel: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      required: true,
    },
    summary: {
      type: String,
      required: true,
    },
    suspiciousBehaviors: [
      {
        behavior: String,
        count: Number,
        severity: String,
        description: String,
      },
    ],
    flaggedLogs: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Log',
      },
    ],
    aiAnalysis: {
      rawAnalysis: String,
      patterns: [String],
      recommendations: [String],
    },
    statistics: {
      totalViolations: Number,
      tabSwitches: Number,
      windowBlurs: Number,
      faceDetectionIssues: Number,
      copyPasteAttempts: Number,
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
    viewedBy: [
      {
        userId: mongoose.Schema.Types.ObjectId,
        viewedAt: Date,
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Indexes
reportSchema.index({ testId: 1, studentId: 1 });
reportSchema.index({ riskScore: 1 });
reportSchema.index({ generatedAt: -1 });

export default mongoose.model('Report', reportSchema);

import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema(
  {
    testId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Test',
      required: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      index: true,
    },
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: false,
      index: true,
    },
    ipAddress: {
      type: String,
      required: true,
    },
    userAgent: {
      type: String,
    },
    studentName: {
      type: String,
      default: null,
      index: true,
    },
    studentPRN: {
      type: String,
      default: null,
      index: true,
    },
    violationCount: {
      type: Number,
      default: 0,
    },
    riskScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    status: {
      type: String,
      enum: ['JOINED', 'IN_PROGRESS', 'COMPLETED', 'ABANDONED'],
      default: 'JOINED',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient queries
sessionSchema.index({ testId: 1, studentId: 1 });
sessionSchema.index({ testId: 1, isActive: 1 });
sessionSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 }); // 90 days TTL
sessionSchema.index({ examId: 1, status: 1 });
sessionSchema.index({ studentId: 1, examId: 1 });
sessionSchema.index({ lastHeartbeat: 1 });
sessionSchema.index({ riskScore: -1 });

// Soft delete by default
sessionSchema.query.notDeleted = function () {
  return this.where({ isDeleted: false });
};

export default mongoose.model('Session', sessionSchema);

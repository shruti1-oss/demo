import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      default: null,
      index: true,
    },
    examId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    action: {
      type: String,
      enum: [
        'EXAM_CREATED',
        'EXAM_STARTED',
        'EXAM_ENDED',
        'EXAM_UPDATED',
        'SESSION_JOINED',
        'SESSION_APPROVED',
        'SESSION_STARTED',
        'SESSION_TERMINATED',
        'VIOLATION_LOGGED',
        'VIOLATION_RESOLVED',
        'RISK_SCORE_UPDATED',
        'USER_LOGGED_IN',
        'USER_LOGGED_OUT',
      ],
      required: true,
      index: true,
    },
    resource: {
      type: String,
      required: true,
    },
    changes: {
      before: mongoose.Schema.Types.Mixed,
      after: mongoose.Schema.Types.Mixed,
    },
    ipAddress: String,
    userAgent: String,
    status: {
      type: String,
      enum: ['SUCCESS', 'FAILURE'],
      default: 'SUCCESS',
    },
    errorMessage: String,
    // Immutable timestamp
    timestamp: {
      type: Date,
      default: Date.now,
      immutable: true,
      index: true,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
  }
);

// Prevent updates on immutable document
auditLogSchema.pre('findByIdAndUpdate', function (next) {
  next(new Error('Audit logs cannot be updated'));
});

auditLogSchema.pre('updateOne', function (next) {
  next(new Error('Audit logs cannot be updated'));
});

// Index for efficient querying
auditLogSchema.index({ examId: 1, timestamp: -1 });
auditLogSchema.index({ userId: 1, action: 1, timestamp: -1 });
auditLogSchema.index({ sessionId: 1, timestamp: -1 });

// Index for retention policies
auditLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7776000 }); // 90 days TTL

export default mongoose.model('AuditLog', auditLogSchema);

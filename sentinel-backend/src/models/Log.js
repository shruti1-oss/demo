import mongoose from 'mongoose';

const logSchema = new mongoose.Schema(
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
      required: false,
      index: true,
    },
    eventType: {
      type: String,
      enum: [
        'TAB_SWITCH',
        'WINDOW_BLUR',
        'COPY',
        'PASTE',
        'PRINT_SCREEN',
        'RIGHT_CLICK',
        'NO_FACE',
        'MULTIPLE_FACES',
        'FACE_NOT_VISIBLE',
        'SUSPICIOUS_ACTIVITY',
        'TEST_START',
        'TEST_END',
      ],
      required: true,
      index: true,
    },
    severity: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'LOW',
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    metadata: {
      url: String,
      tabTitle: String,
      faceCount: Number,
      confidence: Number,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for efficient querying
logSchema.index({ testId: 1, studentId: 1, timestamp: -1 });
logSchema.index({ sessionId: 1, eventType: 1 });
logSchema.index({ timestamp: 1 }, { expireAfterSeconds: 2592000 }); // 30 days TTL for logs

export default mongoose.model('Log', logSchema);

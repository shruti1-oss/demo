import mongoose from 'mongoose';

const violationSchema = new mongoose.Schema(
  {
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      required: true,
      index: true,
    },
    examId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        'COPY_PASTE',
        'TAB_SWITCH',
        'WINDOW_BLUR',
        'NO_FACE',
        'MULTIPLE_FACES',
        'FACE_DETECTION_ERROR',
        'GAZE_AWAY',
        'RIGHT_CLICK',
        'NETWORK_ANOMALY',
        'KEYBOARD_PATTERN_ANOMALY',
        'CONSOLE_OPENED',
        'SCREEN_SHARING_DETECTED',
        'SUSPICIOUS_ACTIVITY',
      ],
      required: true,
      index: true,
    },
    severity: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      required: true,
      index: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: 500,
    },
    metadata: {
      facesDetected: Number,
      gazeConfidence: Number,
      detectionModel: String,
      additionalContext: mongoose.Schema.Types.Mixed,
    },
    resolved: {
      type: Boolean,
      default: false,
      index: true,
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolution: {
      type: String,
      maxlength: 500,
      default: null,
    },
    resolutionTimestamp: {
      type: Date,
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

// Index for common queries
violationSchema.index({ sessionId: 1, timestamp: -1 });
violationSchema.index({ examId: 1, type: 1 });
violationSchema.index({ resolved: 1, timestamp: -1 });

// Virtual for violation category
violationSchema.virtual('category').get(function () {
  const categories = {
    COPY_PASTE: 'input',
    TAB_SWITCH: 'focus',
    WINDOW_BLUR: 'focus',
    NO_FACE: 'biometric',
    MULTIPLE_FACES: 'biometric',
    FACE_DETECTION_ERROR: 'technical',
    GAZE_AWAY: 'biometric',
    RIGHT_CLICK: 'input',
    NETWORK_ANOMALY: 'technical',
    KEYBOARD_PATTERN_ANOMALY: 'behavior',
    CONSOLE_OPENED: 'input',
    SCREEN_SHARING_DETECTED: 'focus',
    SUSPICIOUS_ACTIVITY: 'other',
  };
  return categories[this.type] || 'other';
});

// Soft delete by default
violationSchema.query.notDeleted = function () {
  return this.where({ isDeleted: false });
};

export default mongoose.model('Violation', violationSchema);

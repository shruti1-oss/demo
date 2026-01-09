import mongoose from 'mongoose';

const examSchema = new mongoose.Schema(
  {
    examId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      // Format: 6 character alphanumeric code
      match: [/^[A-Z0-9]{6}$/, 'Exam ID must be 6 alphanumeric characters'],
    },
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Exam title is required'],
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    duration: {
      type: Number,
      required: [true, 'Exam duration is required'],
      min: 5,
      max: 480, // Max 8 hours
    },
    rules: {
      copyPasteAllowed: {
        type: Boolean,
        default: false,
      },
      tabSwitchAllowed: {
        type: Boolean,
        default: false,
      },
      rightClickAllowed: {
        type: Boolean,
        default: false,
      },
      requireFaceDetection: {
        type: Boolean,
        default: true,
      },
      maxViolationsBeforeTermination: {
        type: Number,
        default: 5,
      },
    },
    status: {
      type: String,
      enum: ['CREATED', 'LIVE', 'ENDED'],
      default: 'CREATED',
      index: true,
    },
    startTime: {
      type: Date,
      default: null,
    },
    endTime: {
      type: Date,
      default: null,
    },
    instructions: {
      type: String,
      maxlength: 5000,
    },
    tags: [String],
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

// Virtual for checking if exam is ongoing
examSchema.virtual('isOngoing').get(function () {
  return this.status === 'LIVE' && (!this.endTime || new Date() < this.endTime);
});

// Index for teacher queries
examSchema.index({ teacherId: 1, status: 1 });
examSchema.index({ status: 1, createdAt: -1 });

// Soft delete by default
examSchema.query.notDeleted = function () {
  return this.where({ isDeleted: false });
};

export default mongoose.model('Exam', examSchema);

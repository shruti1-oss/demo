import mongoose from 'mongoose';

const testSchema = new mongoose.Schema(
  {
    testId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      uppercase: true,
      minlength: 6,
    },
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Test title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['CREATED', 'ACTIVE', 'ENDED'],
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
    duration: {
      type: Number, // in minutes
      required: true,
      min: 1,
      max: 480, // 8 hours max
    },
    settings: {
      allowTabSwitch: {
        type: Boolean,
        default: false,
      },
      allowCopyPaste: {
        type: Boolean,
        default: false,
      },
      requireCamera: {
        type: Boolean,
        default: true,
      },
      requireFaceDetection: {
        type: Boolean,
        default: true,
      },
    },
    activeSessions: {
      type: Number,
      default: 0,
    },
    totalStudents: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for performance
testSchema.index({ teacherId: 1, createdAt: -1 });
testSchema.index({ status: 1 });
testSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 }); // 90 days TTL

export default mongoose.model('Test', testSchema);

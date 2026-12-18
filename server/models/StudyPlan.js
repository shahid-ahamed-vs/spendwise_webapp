import mongoose from 'mongoose';

const studyPlanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Study plan title is required'],
      trim: true,
      maxlength: 140,
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: 80,
    },
    topic: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['planned', 'in_progress', 'completed'],
      default: 'planned',
      index: true,
    },
    scheduledDate: {
      type: Date,
      required: [true, 'Scheduled date is required'],
      index: true,
    },
    startTime: {
      type: String,
      trim: true,
      default: '09:00',
    },
    endTime: {
      type: String,
      trim: true,
      default: '10:30',
    },
    plannedMinutes: {
      type: Number,
      required: [true, 'Planned duration is required'],
      min: [5, 'Planned duration must be at least 5 minutes'],
      max: [720, 'Planned duration cannot exceed 12 hours'],
    },
    completedMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    examOrDueDate: {
      type: Date,
      default: null,
    },
    resources: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

studyPlanSchema.index({ userId: 1, scheduledDate: 1 });
studyPlanSchema.index({ userId: 1, status: 1, scheduledDate: 1 });

export const StudyPlan = mongoose.model('StudyPlan', studyPlanSchema);


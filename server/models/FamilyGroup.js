import mongoose from 'mongoose';

const familyMemberSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      trim: true,
      default: '',
    },
    role: {
      type: String,
      enum: ['admin', 'member', 'viewer'],
      default: 'member',
    },
    status: {
      type: String,
      enum: ['active', 'invited'],
      default: 'invited',
    },
    joinedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: true }
);

const familyGroupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Family group name is required'],
      trim: true,
      maxlength: 80,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sharedMonthlyBudgetMinor: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'sharedMonthlyBudgetMinor must be an integer minor unit',
      },
    },
    inviteCode: {
      type: String,
      unique: true,
      required: true,
      trim: true,
    },
    members: {
      type: [familyMemberSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

familyGroupSchema.index({ 'members.userId': 1 });
familyGroupSchema.index({ 'members.email': 1 });

export const FamilyGroup = mongoose.model('FamilyGroup', familyGroupSchema);


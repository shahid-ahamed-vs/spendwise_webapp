import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [80, 'Full name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    accountType: {
      type: String,
      enum: ['finance', 'student'],
      default: 'finance',
    },
    studentProfile: {
      institution: { type: String, trim: true, maxlength: 120, default: '' },
      courseOrGrade: { type: String, trim: true, maxlength: 100, default: '' },
      dailyTargetHours: { type: Number, min: 0.5, max: 18, default: 4 },
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      enum: ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD', 'CAD', 'AUD', 'JPY'],
    },
    country: {
      type: String,
      default: 'India',
      trim: true,
      maxlength: 80,
    },
    workspaceMode: {
      type: String,
      enum: ['personal', 'family', 'business'],
      default: 'personal',
    },
    activeFamilyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FamilyGroup',
      default: null,
    },
    businessName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    theme: {
      type: String,
      enum: ['light', 'dark'],
      default: 'light',
    },
    resetPasswordTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    resetPasswordExpires: {
      type: Date,
      select: false,
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.comparePassword = async function comparePassword(plainText) {
  return bcrypt.compare(plainText, this.passwordHash);
};

userSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: this._id,
    _id: this._id,
    fullName: this.fullName,
    email: this.email,
    accountType: this.accountType || 'finance',
    studentProfile: this.studentProfile || { institution: '', courseOrGrade: '', dailyTargetHours: 4 },
    currency: this.currency,
    country: this.country,
    workspaceMode: this.workspaceMode,
    activeFamilyId: this.activeFamilyId,
    businessName: this.businessName,
    theme: this.theme,
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const User = mongoose.model('User', userSchema);


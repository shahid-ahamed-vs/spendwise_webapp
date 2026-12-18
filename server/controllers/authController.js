import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { issueAuthCookie, clearAuthCookie } from '../middleware/authMiddleware.js';
import { seedDefaultCategoriesForUser } from '../services/categoryService.js';
import { syncBillStatusesAndNotify } from '../services/billReminderService.js';
import { env } from '../config/env.js';

export async function register(req, res, next) {
  try {
    const {
      fullName,
      email,
      password,
      confirmPassword,
      currency = 'INR',
      country = 'India',
      accountType = 'finance',
      institution = '',
      courseOrGrade = '',
      dailyTargetHours = 4,
    } = req.body;

    if (password !== confirmPassword) {
      throw new ApiError(400, 'Passwords do not match.');
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists.');
    }

    const resolvedType = accountType === 'student' ? 'student' : 'finance';
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      fullName,
      email: email.toLowerCase(),
      passwordHash,
      accountType: resolvedType,
      studentProfile: {
        institution: institution || '',
        courseOrGrade: courseOrGrade || '',
        dailyTargetHours: Number(dailyTargetHours) || 4,
      },
      currency: currency.toUpperCase(),
      country,
      lastLoginAt: new Date(),
    });

    await seedDefaultCategoriesForUser(user._id);
    const token = issueAuthCookie(res, user._id);

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      user: user.toSafeObject(),
      token,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

    if (!user || !(await user.comparePassword(password))) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    user.lastLoginAt = new Date();
    await user.save();

    await seedDefaultCategoriesForUser(user._id);
    await syncBillStatusesAndNotify(user._id).catch(() => {});

    const token = issueAuthCookie(res, user._id);

    res.json({
      success: true,
      message: 'Logged in successfully.',
      user: user.toSafeObject(),
      token,
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res) {
  clearAuthCookie(res);
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
}

export async function getMe(req, res, next) {
  try {
    await seedDefaultCategoriesForUser(req.user._id);
    res.json({
      success: true,
      user: req.user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });

    // Always respond cleanly without leaking account existence in production
    if (!user) {
      return res.json({
        success: true,
        message: 'If an account exists for that email, a password reset link has been generated.',
      });
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordTokenHash = tokenHash;
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
    await user.save();

    const resetUrl = `${env.clientUrl}/reset-password/${rawToken}`;

    res.json({
      success: true,
      message: 'Password reset instructions generated.',
      ...(env.nodeEnv !== 'production' ? { resetToken: rawToken, resetUrl } : {}),
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { token, password, confirmPassword } = req.body;
    if (password !== confirmPassword) {
      throw new ApiError(400, 'Passwords do not match.');
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+passwordHash +resetPasswordTokenHash +resetPasswordExpires');

    if (!user) {
      throw new ApiError(400, 'Invalid or expired password reset token.');
    }

    user.passwordHash = await bcrypt.hash(password, 12);
    user.resetPasswordTokenHash = null;
    user.resetPasswordExpires = null;
    await user.save();

    res.json({
      success: true,
      message: 'Password has been reset. You can now sign in.',
    });
  } catch (err) {
    next(err);
  }
}


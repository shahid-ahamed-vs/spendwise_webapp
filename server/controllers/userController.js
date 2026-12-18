import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { FamilyGroup } from '../models/FamilyGroup.js';
import { ApiError } from '../utils/ApiError.js';

export async function updateProfile(req, res, next) {
  try {
    const {
      fullName,
      currency,
      country,
      theme,
      workspaceMode,
      activeFamilyId,
      businessName,
      studentProfile,
      accountType,
    } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) throw new ApiError(404, 'User not found.');

    if (fullName !== undefined) user.fullName = fullName;
    if (currency !== undefined) user.currency = currency.toUpperCase();
    if (country !== undefined) user.country = country;
    if (theme !== undefined && ['light', 'dark'].includes(theme)) user.theme = theme;
    if (businessName !== undefined) user.businessName = businessName;
    if (accountType !== undefined && ['finance', 'student'].includes(accountType)) {
      user.accountType = accountType;
    }
    if (studentProfile !== undefined && typeof studentProfile === 'object') {
      user.studentProfile = {
        institution: studentProfile.institution ?? user.studentProfile?.institution ?? '',
        courseOrGrade: studentProfile.courseOrGrade ?? user.studentProfile?.courseOrGrade ?? '',
        dailyTargetHours: Number(studentProfile.dailyTargetHours ?? user.studentProfile?.dailyTargetHours ?? 4),
      };
    }

    if (workspaceMode !== undefined && ['personal', 'family', 'business'].includes(workspaceMode)) {
      if (workspaceMode === 'family') {
        const targetFamilyId = activeFamilyId || user.activeFamilyId;
        if (targetFamilyId) {
          const group = await FamilyGroup.findOne({
            _id: targetFamilyId,
            'members.userId': user._id,
            'members.status': 'active',
          });
          if (!group) {
            throw new ApiError(403, 'You are not an active member of the selected family group.');
          }
          user.activeFamilyId = group._id;
        }
      }
      user.workspaceMode = workspaceMode;
    }

    if (activeFamilyId !== undefined && activeFamilyId !== null) {
      const group = await FamilyGroup.findOne({
        _id: activeFamilyId,
        'members.userId': user._id,
        'members.status': 'active',
      });
      if (!group) throw new ApiError(403, 'Invalid or unauthorized family group.');
      user.activeFamilyId = group._id;
    }

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    if (newPassword !== confirmPassword) {
      throw new ApiError(400, 'New passwords do not match.');
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user || !(await user.comparePassword(currentPassword))) {
      throw new ApiError(401, 'Current password is incorrect.');
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();

    res.json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (err) {
    next(err);
  }
}


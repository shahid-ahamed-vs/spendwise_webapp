import crypto from 'crypto';
import { FamilyGroup } from '../models/FamilyGroup.js';
import { User } from '../models/User.js';
import { Transaction } from '../models/Transaction.js';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { toMinorUnits } from '../utils/currency.js';
import { getMonthWindow } from '../utils/dateRange.js';

export async function getMyFamilyGroups(req, res, next) {
  try {
    const groups = await FamilyGroup.find({
      $or: [
        { ownerId: req.user._id },
        { 'members.userId': req.user._id },
        { 'members.email': req.user.email.toLowerCase() },
      ],
    }).sort({ createdAt: -1 });

    // Compute member-wise spending for active family group (current month)
    const now = new Date();
    const { start, end } = getMonthWindow(now.getUTCFullYear(), now.getUTCMonth() + 1);

    const enriched = await Promise.all(
      groups.map(async (g) => {
        const obj = g.toObject();
        const spending = await Transaction.aggregate([
          {
            $match: {
              familyGroupId: g._id,
              workspaceMode: 'family',
              date: { $gte: start, $lte: end },
            },
          },
          {
            $group: {
              _id: { userId: '$addedByUserId', type: '$type' },
              name: { $first: '$addedByName' },
              totalMinor: { $sum: '$amountMinor' },
              count: { $sum: 1 },
            },
          },
        ]);

        const memberStatsMap = new Map();
        for (const row of spending) {
          const uid = String(row._id.userId);
          if (!memberStatsMap.has(uid)) {
            memberStatsMap.set(uid, { userId: uid, name: row.name || 'Member', incomeMinor: 0, expenseMinor: 0, count: 0 });
          }
          const entry = memberStatsMap.get(uid);
          if (row._id.type === 'income') entry.incomeMinor += row.totalMinor;
          if (row._id.type === 'expense') entry.expenseMinor += row.totalMinor;
          entry.count += row.count;
        }

        const totalFamilyExpenseMinor = Array.from(memberStatsMap.values()).reduce(
          (s, m) => s + m.expenseMinor,
          0
        );

        return {
          ...obj,
          memberSpending: Array.from(memberStatsMap.values()),
          currentMonthSpentMinor: totalFamilyExpenseMinor,
        };
      })
    );

    res.json({
      success: true,
      groups: enriched,
    });
  } catch (err) {
    next(err);
  }
}

export async function createFamilyGroup(req, res, next) {
  try {
    const { name, sharedMonthlyBudget = 0 } = req.body;
    const sharedMonthlyBudgetMinor = sharedMonthlyBudget
      ? toMinorUnits(sharedMonthlyBudget, req.user.currency)
      : 0;

    const inviteCode = `FAM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const group = await FamilyGroup.create({
      name,
      ownerId: req.user._id,
      sharedMonthlyBudgetMinor,
      inviteCode,
      members: [
        {
          userId: req.user._id,
          email: req.user.email.toLowerCase(),
          name: req.user.fullName,
          role: 'admin',
          status: 'active',
          joinedAt: new Date(),
        },
      ],
    });

    await User.findByIdAndUpdate(req.user._id, {
      activeFamilyId: group._id,
      workspaceMode: 'family',
    });

    res.status(201).json({
      success: true,
      message: 'Family group created and activated.',
      group,
    });
  } catch (err) {
    next(err);
  }
}

export async function inviteFamilyMember(req, res, next) {
  try {
    const group = await FamilyGroup.findById(req.params.id);
    if (!group) throw new ApiError(404, 'Family group not found.');

    const actor = group.members.find(
      (m) => m.userId && String(m.userId) === String(req.user._id) && m.status === 'active'
    );
    if (!actor || actor.role !== 'admin') {
      throw new ApiError(403, 'Only family group admins can invite members.');
    }

    const email = req.body.email.toLowerCase().trim();
    const role = ['admin', 'member', 'viewer'].includes(req.body.role) ? req.body.role : 'member';
    const name = req.body.name?.trim() || '';

    const existing = group.members.find((m) => m.email === email);
    if (existing) {
      throw new ApiError(409, 'This email is already in the family group.');
    }

    const invitedUser = await User.findOne({ email });
    group.members.push({
      userId: invitedUser ? invitedUser._id : null,
      email,
      name: invitedUser?.fullName || name || email.split('@')[0],
      role,
      status: 'invited',
    });

    await group.save();

    if (invitedUser) {
      await Notification.create({
        userId: invitedUser._id,
        type: 'family_invite',
        title: `Family Workspace Invite: ${group.name}`,
        message: `${req.user.fullName} invited you to join "${group.name}" as ${role}. Invite code: ${group.inviteCode}`,
        relatedEntityType: 'FamilyGroup',
        relatedEntityId: group._id,
      }).catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: 'Family member invited.',
      group,
    });
  } catch (err) {
    next(err);
  }
}

export async function joinFamilyGroup(req, res, next) {
  try {
    const { inviteCode } = req.body;
    const group = await FamilyGroup.findOne({ inviteCode: inviteCode.trim().toUpperCase() });
    if (!group) throw new ApiError(404, 'Invalid family invite code.');

    const email = req.user.email.toLowerCase();
    const existing = group.members.find(
      (m) => (m.userId && String(m.userId) === String(req.user._id)) || m.email === email
    );

    if (existing) {
      existing.userId = req.user._id;
      existing.name = req.user.fullName;
      existing.status = 'active';
      existing.joinedAt = existing.joinedAt || new Date();
    } else {
      group.members.push({
        userId: req.user._id,
        email,
        name: req.user.fullName,
        role: 'member',
        status: 'active',
        joinedAt: new Date(),
      });
    }

    await group.save();
    await User.findByIdAndUpdate(req.user._id, {
      activeFamilyId: group._id,
      workspaceMode: 'family',
    });

    res.json({
      success: true,
      message: `Joined "${group.name}" family workspace.`,
      group,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateFamilyGroup(req, res, next) {
  try {
    const group = await FamilyGroup.findById(req.params.id);
    if (!group) throw new ApiError(404, 'Family group not found.');

    const actor = group.members.find(
      (m) => m.userId && String(m.userId) === String(req.user._id) && m.status === 'active'
    );
    if (!actor || actor.role !== 'admin') {
      throw new ApiError(403, 'Only family group admins can update group settings.');
    }

    const { name, sharedMonthlyBudget, memberId, memberRole, removeMemberId } = req.body;
    if (name !== undefined) group.name = name;
    if (sharedMonthlyBudget !== undefined) {
      group.sharedMonthlyBudgetMinor = Math.max(0, toMinorUnits(sharedMonthlyBudget, req.user.currency));
    }
    if (memberId && memberRole && ['admin', 'member', 'viewer'].includes(memberRole)) {
      const target = group.members.id(memberId);
      if (target) {
        if (String(target.userId) === String(group.ownerId) && memberRole !== 'admin') {
          throw new ApiError(400, 'Group owner must remain an admin.');
        }
        target.role = memberRole;
      }
    }
    if (removeMemberId) {
      const target = group.members.id(removeMemberId);
      if (target) {
        if (String(target.userId) === String(group.ownerId)) {
          throw new ApiError(400, 'Cannot remove the group owner.');
        }
        target.deleteOne();
      }
    }

    await group.save();
    res.json({
      success: true,
      message: 'Family group updated.',
      group,
    });
  } catch (err) {
    next(err);
  }
}


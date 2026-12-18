import { SavingsGoal } from '../models/SavingsGoal.js';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { toMinorUnits } from '../utils/currency.js';

function enrichGoal(goal) {
  const obj = goal.toObject ? goal.toObject() : { ...goal };
  const remainingMinor = Math.max(0, obj.targetAmountMinor - obj.currentSavingsMinor);
  const progressPercentage =
    obj.targetAmountMinor > 0
      ? Math.min(100, Number(((obj.currentSavingsMinor / obj.targetAmountMinor) * 100).toFixed(1)))
      : 0;
  return {
    ...obj,
    remainingMinor,
    progressPercentage,
  };
}

export async function listSavingsGoals(req, res, next) {
  try {
    const goals = await SavingsGoal.find({ userId: req.user._id }).sort({ status: 1, targetDate: 1 });
    res.json({
      success: true,
      goals: goals.map(enrichGoal),
    });
  } catch (err) {
    next(err);
  }
}

export async function createSavingsGoal(req, res, next) {
  try {
    const { name, targetAmount, currentSavings = 0, targetDate, description = '', icon = 'Target' } = req.body;
    const targetAmountMinor = toMinorUnits(targetAmount, req.user.currency);
    const currentSavingsMinor = toMinorUnits(currentSavings, req.user.currency);

    if (targetAmountMinor <= 0) throw new ApiError(400, 'Target amount must be greater than zero.');

    const status = currentSavingsMinor >= targetAmountMinor ? 'completed' : 'in_progress';
    const goal = await SavingsGoal.create({
      userId: req.user._id,
      name,
      targetAmountMinor,
      currentSavingsMinor,
      targetDate: new Date(targetDate),
      description,
      icon,
      status,
    });

    res.status(201).json({
      success: true,
      message: 'Savings goal created successfully.',
      goal: enrichGoal(goal),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSavingsGoal(req, res, next) {
  try {
    const goal = await SavingsGoal.findOne({ _id: req.params.id, userId: req.user._id });
    if (!goal) throw new ApiError(404, 'Savings goal not found.');

    const { name, targetAmount, currentSavings, targetDate, description, icon } = req.body;
    if (name !== undefined) goal.name = name;
    if (targetAmount !== undefined) {
      const m = toMinorUnits(targetAmount, req.user.currency);
      if (m <= 0) throw new ApiError(400, 'Target amount must be greater than zero.');
      goal.targetAmountMinor = m;
    }
    if (currentSavings !== undefined) {
      goal.currentSavingsMinor = Math.max(0, toMinorUnits(currentSavings, req.user.currency));
    }
    if (targetDate !== undefined) goal.targetDate = new Date(targetDate);
    if (description !== undefined) goal.description = description;
    if (icon !== undefined) goal.icon = icon;

    goal.status = goal.currentSavingsMinor >= goal.targetAmountMinor ? 'completed' : 'in_progress';
    await goal.save();

    if (goal.status === 'completed') {
      await Notification.findOneAndUpdate(
        { userId: req.user._id, dedupeKey: `goal:${goal._id}:completed` },
        {
          userId: req.user._id,
          type: 'goal_completed',
          title: `Goal Completed: ${goal.name}`,
          message: `Congratulations! You reached your target for "${goal.name}".`,
          relatedEntityType: 'SavingsGoal',
          relatedEntityId: goal._id,
          dedupeKey: `goal:${goal._id}:completed`,
        },
        { upsert: true }
      ).catch(() => {});
    }

    res.json({
      success: true,
      message: 'Savings goal updated.',
      goal: enrichGoal(goal),
    });
  } catch (err) {
    next(err);
  }
}

export async function contributeToGoal(req, res, next) {
  try {
    const goal = await SavingsGoal.findOne({ _id: req.params.id, userId: req.user._id });
    if (!goal) throw new ApiError(404, 'Savings goal not found.');

    const addMinor = toMinorUnits(req.body.amount, req.user.currency);
    if (addMinor <= 0) throw new ApiError(400, 'Contribution amount must be greater than zero.');

    goal.currentSavingsMinor += addMinor;
    goal.status = goal.currentSavingsMinor >= goal.targetAmountMinor ? 'completed' : 'in_progress';
    await goal.save();

    if (goal.status === 'completed') {
      await Notification.findOneAndUpdate(
        { userId: req.user._id, dedupeKey: `goal:${goal._id}:completed` },
        {
          userId: req.user._id,
          type: 'goal_completed',
          title: `Goal Completed: ${goal.name}`,
          message: `Congratulations! You reached your target for "${goal.name}".`,
          relatedEntityType: 'SavingsGoal',
          relatedEntityId: goal._id,
          dedupeKey: `goal:${goal._id}:completed`,
        },
        { upsert: true }
      ).catch(() => {});
    }

    res.json({
      success: true,
      message: 'Contribution added to savings goal.',
      goal: enrichGoal(goal),
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteSavingsGoal(req, res, next) {
  try {
    const goal = await SavingsGoal.findOne({ _id: req.params.id, userId: req.user._id });
    if (!goal) throw new ApiError(404, 'Savings goal not found.');

    await goal.deleteOne();
    res.json({
      success: true,
      message: 'Savings goal deleted.',
    });
  } catch (err) {
    next(err);
  }
}


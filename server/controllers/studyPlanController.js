import { StudyPlan } from '../models/StudyPlan.js';
import { ApiError } from '../utils/ApiError.js';
import { resolveDateRange } from '../utils/dateRange.js';

export async function listStudyPlans(req, res, next) {
  try {
    const { status, priority, subject, search, period, startDate, endDate, tzOffsetMinutes = 0 } = req.query;
    const filter = { userId: req.user._id };

    if (status && ['planned', 'in_progress', 'completed'].includes(status)) {
      filter.status = status;
    }
    if (priority && ['low', 'medium', 'high'].includes(priority)) {
      filter.priority = priority;
    }
    if (subject && subject.trim()) {
      filter.subject = subject.trim();
    }
    if (period && period !== 'all') {
      const { start, end } = resolveDateRange({ period, startDate, endDate, tzOffsetMinutes });
      filter.scheduledDate = { $gte: start, $lte: end };
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { subject: regex }, { topic: regex }, { notes: regex }];
    }

    const [plans, allUserPlans] = await Promise.all([
      StudyPlan.find(filter).sort({ scheduledDate: 1, startTime: 1, createdAt: -1 }),
      StudyPlan.find({ userId: req.user._id }),
    ]);

    const totalCount = allUserPlans.length;
    const completedCount = allUserPlans.filter((p) => p.status === 'completed').length;
    const inProgressCount = allUserPlans.filter((p) => p.status === 'in_progress').length;
    const totalPlannedMinutes = allUserPlans.reduce((s, p) => s + (p.plannedMinutes || 0), 0);
    const totalCompletedMinutes = allUserPlans.reduce((s, p) => s + (p.completedMinutes || 0), 0);

    const subjectMap = new Map();
    for (const p of allUserPlans) {
      if (!subjectMap.has(p.subject)) {
        subjectMap.set(p.subject, {
          subject: p.subject,
          plannedHours: 0,
          completedHours: 0,
          sessions: 0,
        });
      }
      const row = subjectMap.get(p.subject);
      row.plannedHours = Number((row.plannedHours + p.plannedMinutes / 60).toFixed(2));
      row.completedHours = Number((row.completedHours + p.completedMinutes / 60).toFixed(2));
      row.sessions += 1;
    }

    res.json({
      success: true,
      plans,
      summary: {
        totalCount,
        completedCount,
        inProgressCount,
        plannedCount: totalCount - completedCount - inProgressCount,
        totalPlannedHours: Number((totalPlannedMinutes / 60).toFixed(1)),
        totalCompletedHours: Number((totalCompletedMinutes / 60).toFixed(1)),
        completionRate: totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0,
      },
      subjectBreakdown: Array.from(subjectMap.values()),
    });
  } catch (err) {
    next(err);
  }
}

export async function createStudyPlan(req, res, next) {
  try {
    const {
      title,
      subject,
      topic = '',
      priority = 'medium',
      status = 'planned',
      scheduledDate,
      startTime = '09:00',
      endTime = '10:30',
      plannedMinutes,
      completedMinutes = 0,
      examOrDueDate = null,
      resources = '',
      notes = '',
    } = req.body;

    const plan = await StudyPlan.create({
      userId: req.user._id,
      title,
      subject,
      topic,
      priority,
      status,
      scheduledDate: new Date(scheduledDate),
      startTime,
      endTime,
      plannedMinutes: Number(plannedMinutes),
      completedMinutes: Number(completedMinutes) || 0,
      examOrDueDate: examOrDueDate ? new Date(examOrDueDate) : null,
      resources,
      notes,
    });

    res.status(201).json({
      success: true,
      message: 'Study plan created.',
      plan,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateStudyPlan(req, res, next) {
  try {
    const plan = await StudyPlan.findOne({ _id: req.params.id, userId: req.user._id });
    if (!plan) throw new ApiError(404, 'Study plan not found.');

    const fields = [
      'title',
      'subject',
      'topic',
      'priority',
      'status',
      'startTime',
      'endTime',
      'resources',
      'notes',
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) plan[f] = req.body[f];
    }

    if (req.body.scheduledDate !== undefined) plan.scheduledDate = new Date(req.body.scheduledDate);
    if (req.body.examOrDueDate !== undefined) {
      plan.examOrDueDate = req.body.examOrDueDate ? new Date(req.body.examOrDueDate) : null;
    }
    if (req.body.plannedMinutes !== undefined) plan.plannedMinutes = Number(req.body.plannedMinutes);
    if (req.body.completedMinutes !== undefined) plan.completedMinutes = Math.max(0, Number(req.body.completedMinutes));

    if (plan.status === 'completed' && plan.completedMinutes < plan.plannedMinutes) {
      plan.completedMinutes = plan.plannedMinutes;
    }

    await plan.save();
    res.json({
      success: true,
      message: 'Study plan updated.',
      plan,
    });
  } catch (err) {
    next(err);
  }
}

export async function logStudyProgress(req, res, next) {
  try {
    const plan = await StudyPlan.findOne({ _id: req.params.id, userId: req.user._id });
    if (!plan) throw new ApiError(404, 'Study plan not found.');

    const { addMinutes = 0, status } = req.body || {};
    if (addMinutes > 0) {
      plan.completedMinutes = Math.max(0, (plan.completedMinutes || 0) + Number(addMinutes));
      if (plan.completedMinutes >= plan.plannedMinutes) {
        plan.status = 'completed';
      } else if (plan.status === 'planned') {
        plan.status = 'in_progress';
      }
    }

    if (status && ['planned', 'in_progress', 'completed'].includes(status)) {
      plan.status = status;
      if (status === 'completed' && plan.completedMinutes < plan.plannedMinutes) {
        plan.completedMinutes = plan.plannedMinutes;
      }
    }

    await plan.save();
    res.json({
      success: true,
      message: 'Study progress logged.',
      plan,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteStudyPlan(req, res, next) {
  try {
    const plan = await StudyPlan.findOne({ _id: req.params.id, userId: req.user._id });
    if (!plan) throw new ApiError(404, 'Study plan not found.');

    await plan.deleteOne();
    res.json({
      success: true,
      message: 'Study plan deleted.',
    });
  } catch (err) {
    next(err);
  }
}


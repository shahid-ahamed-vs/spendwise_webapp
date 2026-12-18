import { BillReminder } from '../models/BillReminder.js';
import { Notification } from '../models/Notification.js';

export async function syncBillStatusesAndNotify(userId) {
  const now = new Date();
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
  const threeDaysAhead = new Date(startOfToday.getTime() + 3 * 24 * 60 * 60 * 1000);

  // Mark past-due upcoming bills as overdue
  await BillReminder.updateMany(
    { userId, status: 'upcoming', dueDate: { $lt: startOfToday } },
    { $set: { status: 'overdue' } }
  );

  const attentionBills = await BillReminder.find({
    userId,
    status: { $in: ['upcoming', 'overdue'] },
    dueDate: { $lte: threeDaysAhead },
  });

  for (const bill of attentionBills) {
    const isOverdue = bill.status === 'overdue';
    const type = isOverdue ? 'bill_overdue' : 'bill_due';
    const dedupeKey = `bill:${bill._id}:${type}:${bill.dueDate.toISOString().slice(0, 10)}`;
    const exists = await Notification.findOne({ userId, dedupeKey });
    if (!exists) {
      await Notification.create({
        userId,
        type,
        title: isOverdue ? `Overdue Bill: ${bill.name}` : `Upcoming Bill Due: ${bill.name}`,
        message: isOverdue
          ? `${bill.name} was due on ${bill.dueDate.toISOString().slice(0, 10)}.`
          : `${bill.name} is due on ${bill.dueDate.toISOString().slice(0, 10)}.`,
        relatedEntityType: 'BillReminder',
        relatedEntityId: bill._id,
        dedupeKey,
      });
    }
  }
}

export function advanceDueDate(date, recurrence) {
  const d = new Date(date);
  switch (recurrence) {
    case 'weekly':
      d.setUTCDate(d.getUTCDate() + 7);
      return d;
    case 'monthly':
      d.setUTCMonth(d.getUTCMonth() + 1);
      return d;
    case 'quarterly':
      d.setUTCMonth(d.getUTCMonth() + 3);
      return d;
    case 'yearly':
      d.setUTCFullYear(d.getUTCFullYear() + 1);
      return d;
    default:
      return null;
  }
}


import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { syncBillStatusesAndNotify } from '../services/billReminderService.js';

export async function listNotifications(req, res, next) {
  try {
    await syncBillStatusesAndNotify(req.user._id).catch(() => {});
    const notifications = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);

    const unreadCount = await Notification.countDocuments({ userId: req.user._id, isRead: false });

    res.json({
      success: true,
      unreadCount,
      notifications,
    });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: { isRead: true } },
      { new: true }
    );
    if (!notification) throw new ApiError(404, 'Notification not found.');

    res.json({
      success: true,
      notification,
    });
  } catch (err) {
    next(err);
  }
}

export async function markAllRead(req, res, next) {
  try {
    await Notification.updateMany({ userId: req.user._id, isRead: false }, { $set: { isRead: true } });
    res.json({
      success: true,
      message: 'All notifications marked as read.',
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteNotification(req, res, next) {
  try {
    const notification = await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!notification) throw new ApiError(404, 'Notification not found.');

    res.json({
      success: true,
      message: 'Notification removed.',
    });
  } catch (err) {
    next(err);
  }
}


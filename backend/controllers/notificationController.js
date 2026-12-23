const mongoose = require('mongoose');
const Notification = require('../models/notificationModel');
const User = require('../models/userModel');
const socketManager = require('../config/socketManager');

// The user setting that can turn each type off (Settings > Notifications)
const PREFERENCE_BY_TYPE = {
  comment: 'notifyComments',
  reply: 'notifyReplies',
  like: 'notifyLikes',
};

const SENDER_FIELDS = 'username profile';

// Chat messages have their own unread badge in Messages. Older ones saved as notifications stay hidden.
const VISIBLE = { $ne: 'message' };

// The shape the frontend reads (NotificationContext.jsx): `message` is the line it shows
const serialize = (notification) => {
  const plain = typeof notification.toObject === 'function' ? notification.toObject() : notification;
  const data = plain.data instanceof Map ? Object.fromEntries(plain.data) : plain.data || {};
  return {
    _id: plain._id,
    type: plain.type,
    title: plain.title,
    message: plain.body || plain.title || '',
    data,
    sender: plain.sender,
    isRead: Boolean(plain.isRead),
    createdAt: plain.createdAt,
  };
};

// Creates a notification unless it's for the sender themself or the recipient turned the type
// off, then pushes it to the recipient's open sockets. Resolves to the notification or null.
const createNotification = async ({ recipient, sender, type, title, body, data }) => {
  if (!recipient) return null;
  if (sender && String(sender) === String(recipient)) return null;

  const preference = PREFERENCE_BY_TYPE[type];
  if (preference) {
    const user = await User.findById(recipient).select(preference).lean();
    if (!user || user[preference] === false) return null;
  }

  const notification = await Notification.create({
    recipient,
    sender,
    type,
    title,
    body,
    data: data || {},
  });
  await notification.populate('sender', SENDER_FIELDS);
  socketManager.emitToUser(recipient, 'newNotification', serialize(notification));
  return notification;
};

// For callers whose own work must not fail because a notification couldn't be made
const notifySafely = async (details) => {
  try {
    return await createNotification(details);
  } catch (err) {
    console.error('createNotification error:', err.message);
    return null;
  }
};

// GET /api/notifications
const getNotifications = async (req, res) => {
  try {
    const userId = req.payload.id;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);
    const { type, unreadOnly } = req.query;
    let cursor = null;

    if (req.query.cursor) {
      const parts = String(req.query.cursor).split('|');
      if (parts.length !== 2 || !mongoose.isValidObjectId(parts[1])) {
        return res.status(400).json({ message: 'Invalid notification cursor.' });
      }
      const createdAt = new Date(parts[0]);
      if (Number.isNaN(createdAt.getTime())) {
        return res.status(400).json({ message: 'Invalid notification cursor.' });
      }
      cursor = { createdAt, _id: new mongoose.Types.ObjectId(parts[1]) };
    }

    const filter = { recipient: userId, type: VISIBLE };
    if (typeof type === 'string' && type && type !== 'message') filter.type = type;
    if (unreadOnly === 'true') filter.isRead = false;

    if (cursor) {
      filter.$or = [
        { createdAt: { $lt: cursor.createdAt } },
        { createdAt: cursor.createdAt, _id: { $lt: cursor._id } },
      ];
    }
    const skip = cursor ? 0 : (page - 1) * limit;

    const [results, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit + 1)
        .populate('sender', SENDER_FIELDS)
        .lean(),
      Notification.countDocuments({ recipient: userId, isRead: false, type: VISIBLE }),
    ]);

    const hasMore = results.length > limit;
    const notifications = hasMore ? results.slice(0, limit) : results;

    return res.status(200).json({ notifications: notifications.map(serialize), unreadCount, hasMore });
  } catch (err) {
    console.error('getNotifications error:', err);
    return res.status(500).json({ message: 'Server error fetching notifications.' });
  }
};

// PUT /api/notifications/:id/read
const markNotificationRead = async (req, res) => {
  try {
    const userId = req.payload.id;
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid notification ID.' });
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipient: userId },
      { isRead: true, readAt: new Date() },
      { returnDocument: 'after' }
    );

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found.' });
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('markNotificationRead error:', err);
    return res.status(500).json({ message: 'Server error marking the notification as read.' });
  }
};

// PUT /api/notifications/read
const markAllRead = async (req, res) => {
  try {
    const userId = req.payload.id;

    const result = await Notification.updateMany(
      { recipient: userId, isRead: false },
      { isRead: true, readAt: new Date() }
    );

    return res.status(200).json({ success: true, count: result.modifiedCount });
  } catch (err) {
    console.error('markAllRead error:', err);
    return res.status(500).json({ message: 'Server error marking all notifications as read.' });
  }
};

// DELETE /api/notifications/:id
const deleteNotification = async (req, res) => {
  try {
    const userId = req.payload.id;
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid notification ID.' });
    }

    const notification = await Notification.findOneAndDelete({ _id: id, recipient: userId });

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found.' });
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('deleteNotification error:', err);
    return res.status(500).json({ message: 'Server error deleting notification.' });
  }
};

// DELETE /api/notifications
const clearAllNotifications = async (req, res) => {
  try {
    const userId = req.payload.id;

    await Notification.deleteMany({ recipient: userId });

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('clearAllNotifications error:', err);
    return res.status(500).json({ message: 'Server error clearing notifications.' });
  }
};

// GET /api/notifications/unread-count
const getUnreadCount = async (req, res) => {
  try {
    const userId = req.payload.id;

    const count = await Notification.countDocuments({ recipient: userId, isRead: false, type: VISIBLE });

    return res.status(200).json({ count });
  } catch (err) {
    console.error('getUnreadCount error:', err);
    return res.status(500).json({ message: 'Server error fetching the unread count.' });
  }
};

module.exports = {
  PREFERENCE_BY_TYPE,
  createNotification,
  notifySafely,
  getNotifications,
  markNotificationRead,
  markAllRead,
  deleteNotification,
  clearAllNotifications,
  getUnreadCount,
};

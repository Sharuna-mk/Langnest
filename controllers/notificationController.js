const Notification = require('../models/notificationModel');
const User = require('../models/userModel');

// Helper: create a notification (used by other controllers / socket layer)
const createNotification = async ({ recipient, sender, type, title, body, data }) => {
  try {
    const notification = await Notification.create({
      recipient,
      sender,
      type,
      title,
      body,
      data: data || {},
    });
    return notification;
  } catch (err) {
    console.error('createNotification error:', err);
    throw err;
  }
};

// GET /api/notifications
const getNotifications = async (req, res) => {
  try {
    const userId = req.payload.id;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const { type, unisReadOnly } = req.query;

    const filter = { recipient: userId };

    if (type) {
      filter.type = type;
    }

    if (unisReadOnly === 'true') {
      filter.isRead = false;
    }

    const skip = (page - 1) * limit;

    const [notifications, unisReadCount, total] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('sender', 'name username avatar'),
      Notification.countDocuments({ recipient: userId, isRead: false }),
      Notification.countDocuments(filter),
    ]);

    const hasMore = skip + notifications.length < total;

    return res.status(200).json({ notifications, unisReadCount, hasMore });
  } catch (err) {
    console.error('getNotifications error:', err);
    return res.status(500).json({ message: 'Server error fetching notifications.' });
  }
};

// PUT /api/notifications/:id/isRead
const markNotificationRead = async (req, res) => {
  try {
    const userId = req.payload.id;
    const { id } = req.params;

    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipient: userId },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found.' });
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('markNotificationRead error:', err);
    return res.status(500).json({ message: 'Server error marking notification as isRead.' });
  }
};

// PUT /api/notifications/isRead-all
const markAllRead = async (req, res) => {
  try {
    const userId = req.payload.id;

    const result = await Notification.updateMany(
      { recipient: userId, isRead: false },
      { isRead: true }
    );

    return res.status(200).json({ success: true, count: result.modifiedCount });
  } catch (err) {
    console.error('markAllRead error:', err);
    return res.status(500).json({ message: 'Server error marking all notifications as isRead.' });
  }
};

// DELETE /api/notifications/:id
const deleteNotification = async (req, res) => {
  try {
    const userId = req.payload.id;
    const { id } = req.params;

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

// DELETE /api/notifications/clear-all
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

// GET /api/notifications/unisRead-count
const getUnisReadCount = async (req, res) => {
  try {
    const userId = req.payload.id;

    const count = await Notification.countDocuments({ recipient: userId, isRead: false });

    return res.status(200).json({ count });
  } catch (err) {
    console.error('getUnisReadCount error:', err);
    return res.status(500).json({ message: 'Server error fetching unisRead count.' });
  }
};

module.exports = {
  createNotification,
  getNotifications,
  markNotificationRead,
  markAllRead,
  deleteNotification,
  clearAllNotifications,
  getUnisReadCount,
};

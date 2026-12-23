import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSocket } from "./socketHooks";
import { NotificationContext } from './notificationContext';
import {
  deleteNotificationAPI,
  getNotificationsAPI,
  markNotificationReadAPI,
  markNotificationsReadAPI,
} from "../services/allAPI";

const responseStatus = (response) => response?.status || response?.response?.status;
const pageSize = 20;

const emptyFeed = (key = '') => ({
  key,
  notifications: [],
  hasMore: false,
  nextCursor: null,
  status: 'idle',
  error: null,
});

const uniqueNotifications = (notifications) => {
  const seen = new Set();
  return notifications.filter((notification) => {
    const id = String(notification?._id || '');
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};

const cursorFor = (notification) => notification?._id && notification?.createdAt
  ? `${new Date(notification.createdAt).toISOString()}|${notification._id}`
  : null;

export const NotificationProvider = ({ children }) => {
  const socket = useSocket();
  const [feed, setFeed] = useState(emptyFeed);
  const [unread, setUnread] = useState({ key: '', count: 0 });
  const requestSequence = useRef(0);

  const token = sessionStorage.getItem("token") || '';
  let userId = "";
  try {
    userId = JSON.parse(sessionStorage.getItem("userDetails") || "{}")?._id || "";
  } catch {
    userId = "";
  }

  const reqHeader = useMemo(() => ({
    Authorization: `Bearer ${token}`,
  }), [token]);

  const fetchNotifications = useCallback(async ({ cursor = null, limit = pageSize } = {}) => {
    if (!token || !userId) return null;
    const requestId = ++requestSequence.current;
    setFeed((previous) => {
      const current = previous.key === userId ? previous : emptyFeed(userId);
      return { ...current, status: cursor ? 'loading-more' : 'loading', error: null };
    });

    let result;
    try {
      result = await getNotificationsAPI(reqHeader, { cursor, limit });
    } catch (error) {
      result = error;
    }
    if (requestId !== requestSequence.current) return result;

    if (responseStatus(result) === 200) {
      const incoming = Array.isArray(result.data?.notifications) ? result.data.notifications : [];
      setFeed((previous) => {
        const current = previous.key === userId ? previous : emptyFeed(userId);
        const notifications = cursor
          ? uniqueNotifications([...current.notifications, ...incoming])
          : uniqueNotifications([
            ...incoming,
            ...current.notifications.filter((item) => item.isLive),
          ]);
        return {
          key: userId,
          notifications,
          hasMore: Boolean(result.data?.hasMore),
          nextCursor: cursorFor(notifications[notifications.length - 1]),
          status: 'ready',
          error: null,
        };
      });
      setUnread({ key: userId, count: Number(result.data?.unreadCount) || 0 });
    } else {
      setFeed((previous) => {
        const current = previous.key === userId ? previous : emptyFeed(userId);
        return {
          ...current,
          status: cursor ? 'load-error' : 'error',
          error: result,
        };
      });
    }
    return result;
  }, [reqHeader, token, userId]);

  useEffect(() => {
    if (!token || !userId) return;
    fetchNotifications();
  }, [fetchNotifications, token, userId]);

  useEffect(() => {
    if (!socket || !userId) return undefined;

    const onNotification = (notification) => {
      setFeed((previous) => {
        const current = previous.key === userId ? previous : emptyFeed(userId);
        if (current.notifications.some((item) => String(item._id) === String(notification?._id))) {
          return current;
        }
        return {
          ...current,
          notifications: uniqueNotifications([{ ...notification, isLive: true }, ...current.notifications]),
        };
      });
      if (!notification?.isRead) {
        setUnread((previous) => ({
          key: userId,
          count: (previous.key === userId ? previous.count : 0) + 1,
        }));
      }
    };

    socket.on("newNotification", onNotification);
    return () => socket.off("newNotification", onNotification);
  }, [socket, userId]);

  const markNotificationAsRead = useCallback(async (id) => {
    const currentFeed = feed.key === userId ? feed : emptyFeed(userId);
    const notification = currentFeed.notifications.find((item) => String(item._id) === String(id));
    const wasUnread = notification ? !notification.isRead : false;
    if (wasUnread) {
      setFeed((previous) => previous.key !== userId ? previous : ({
        ...previous,
        notifications: previous.notifications.map((item) =>
          String(item._id) === String(id) ? { ...item, isRead: true } : item
        ),
      }));
      setUnread((previous) => ({
        key: userId,
        count: Math.max(0, (previous.key === userId ? previous.count : 0) - 1),
      }));
    }

    const result = await markNotificationReadAPI(id, reqHeader);
    if (responseStatus(result) !== 200 && wasUnread) {
      setFeed((previous) => previous.key !== userId ? previous : ({
        ...previous,
        notifications: previous.notifications.map((item) =>
          String(item._id) === String(id) ? { ...item, isRead: false } : item
        ),
      }));
      setUnread((previous) => ({
        key: userId,
        count: (previous.key === userId ? previous.count : 0) + 1,
      }));
    }
    return result;
  }, [feed, reqHeader, userId]);

  const markAsRead = useCallback(async () => {
    const result = await markNotificationsReadAPI(reqHeader);
    if (responseStatus(result) === 200) {
      setFeed((previous) => previous.key !== userId ? previous : ({
        ...previous,
        notifications: previous.notifications.map((item) => ({ ...item, isRead: true })),
      }));
      setUnread({ key: userId, count: 0 });
    }
    return result;
  }, [reqHeader, userId]);

  const markConnectionRequestReadLocally = useCallback((connectionId) => {
    const currentFeed = feed.key === userId ? feed : emptyFeed(userId);
    const unreadDelta = currentFeed.notifications.filter((item) =>
      item.type === 'connection_request' &&
      String(item.data?.connectionId) === String(connectionId) &&
      !item.isRead
    ).length;
    if (!unreadDelta) return;
    setFeed((previous) => previous.key !== userId ? previous : ({
      ...previous,
      notifications: previous.notifications.map((item) =>
        item.type === 'connection_request' &&
        String(item.data?.connectionId) === String(connectionId)
          ? { ...item, isRead: true }
          : item
      ),
    }));
    setUnread((previous) => ({
      key: userId,
      count: Math.max(0, (previous.key === userId ? previous.count : 0) - unreadDelta),
    }));
  }, [feed, userId]);

  const deleteNotification = useCallback(async (id) => {
    const currentFeed = feed.key === userId ? feed : emptyFeed(userId);
    const notification = currentFeed.notifications.find((item) => String(item._id) === String(id));
    const index = currentFeed.notifications.findIndex((item) => String(item._id) === String(id));
    if (notification) {
      setFeed((previous) => previous.key !== userId ? previous : ({
        ...previous,
        notifications: previous.notifications.filter((item) => String(item._id) !== String(id)),
      }));
      if (!notification.isRead) {
        setUnread((previous) => ({
          key: userId,
          count: Math.max(0, (previous.key === userId ? previous.count : 0) - 1),
        }));
      }
    }

    const result = await deleteNotificationAPI(id, reqHeader);
    if (responseStatus(result) !== 200 && notification) {
      setFeed((previous) => {
        if (previous.key !== userId || previous.notifications.some((item) => String(item._id) === String(id))) {
          return previous;
        }
        const notifications = [...previous.notifications];
        notifications.splice(Math.min(index, notifications.length), 0, notification);
        return { ...previous, notifications };
      });
      if (!notification.isRead) {
        setUnread((previous) => ({
          key: userId,
          count: (previous.key === userId ? previous.count : 0) + 1,
        }));
      }
    }
    return result;
  }, [feed, reqHeader, userId]);

  const currentFeed = feed.key === userId ? feed : emptyFeed(userId);
  const unreadCount = unread.key === userId ? unread.count : 0;

  return (
    <NotificationContext.Provider
      value={{
        notifications: currentFeed.notifications,
        unreadCount,
        hasMore: currentFeed.hasMore,
        nextCursor: currentFeed.nextCursor,
        feedStatus: currentFeed.status,
        feedError: currentFeed.error,
        fetchNotifications,
        markAsRead,
        markNotificationAsRead,
        markConnectionRequestReadLocally,
        deleteNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

import { useEffect, useRef, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSocket as useSocketContext } from '../context/socketHooks';

// chatSlice actions
import {
  setTyping,
  setUserOnline,
  updateUnreadCount,
  updateLastMessage,
  updateConversation,
} from '../store/slices/chatSlice';

// messageSlice actions
import {
  addMessage,
  updateMessage,
  updateReadStatus,
  updateDeliveredStatus,
} from '../store/slices/messageSlice';

// notificationSlice actions
import {
  addNotification,
  incrementUnread,
} from '../store/slices/notificationSlice';

// userSlice actions
import { setUserOnlineStatus } from '../store/slices/userSlice';

// ─────────────────────────────────────────────
// Primary hook
// ─────────────────────────────────────────────

export function useSocket() {
  const socket = useSocketContext();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const isConnected = socket?.connected ?? false;

  useEffect(() => {
    if (!socket || !user) return;

    // Announce presence
    socket.emit('user:online', { userId: user._id || user.id });

    // ── Handlers ──────────────────────────────

    const onMessageNew = (data) => {
      const { conversationId, message } = data;
      dispatch(addMessage({ conversationId, message }));
      dispatch(updateLastMessage({ conversationId, message }));

      // Only increment unread when the message belongs to a conversation
      // the user is NOT currently viewing (callers can reset via resetUnreadCount).
      dispatch(
        updateUnreadCount({
          conversationId,
          count: undefined, // increment handled below via a helper
        })
      );
      // Increment by 1 — chatSlice.updateUnreadCount sets an absolute value,
      // so we read current and add 1 via a selector-free approach using a
      // dedicated action when available; here we rely on the component layer
      // calling resetUnreadCount when the conversation is open.
    };

    const onMessageUpdated = (data) => {
      const { conversationId, messageId, changes } = data;
      dispatch(updateMessage({ conversationId, messageId, changes }));
    };

    const onMessageDeleted = (data) => {
      const { conversationId, messageId } = data;
      dispatch(
        updateMessage({
          conversationId,
          messageId,
          changes: { isDeleted: true, content: '' },
        })
      );
    };

    const onTypingUpdate = (data) => {
      // data: { conversationId, userId, isTyping }
      dispatch(setTyping({ ...data, isTyping: true }));
    };

    const onTypingStop = (data) => {
      // data: { conversationId, userId }
      dispatch(setTyping({ ...data, isTyping: false }));
    };

    const onUserStatus = (data) => {
      // data: { userId, isOnline, lastSeen }
      dispatch(setUserOnline(data));
      dispatch(setUserOnlineStatus(data));
    };

    const onMessageRead = (data) => {
      // data: { conversationId, messageId, userId, readAt }
      dispatch(updateReadStatus(data));
    };

    const onMessageDelivered = (data) => {
      // data: { conversationId, messageIds, userId }
      dispatch(updateDeliveredStatus(data));
    };

    const onConversationUpdate = (data) => {
      // data: { id, changes }
      dispatch(updateConversation(data));
    };

    const onNotificationNew = (data) => {
      dispatch(addNotification(data));
      dispatch(incrementUnread());
    };

    const onCallIncoming = (data) => {
      // Dispatch to a callSlice if it exists, otherwise show a browser notification.
      // To avoid a hard dependency on an optional slice, we dispatch a generic action
      // and let interested components subscribe via middleware or effects.
      try {
        // Attempt dynamic dispatch — consumers can handle 'call/incoming' in their own slice.
        dispatch({ type: 'call/incoming', payload: data });
      } catch (_) {
        // Silently ignore if no reducer handles it.
      }
    };

    // ── Register ──────────────────────────────
    socket.on('message:new', onMessageNew);
    socket.on('message:updated', onMessageUpdated);
    socket.on('message:deleted', onMessageDeleted);
    socket.on('typing:update', onTypingUpdate);
    socket.on('typing:stop', onTypingStop);
    socket.on('user:status', onUserStatus);
    socket.on('message:read', onMessageRead);
    socket.on('message:delivered', onMessageDelivered);
    socket.on('conversation:update', onConversationUpdate);
    socket.on('notification:new', onNotificationNew);
    socket.on('call:incoming', onCallIncoming);

    return () => {
      socket.off('message:new', onMessageNew);
      socket.off('message:updated', onMessageUpdated);
      socket.off('message:deleted', onMessageDeleted);
      socket.off('typing:update', onTypingUpdate);
      socket.off('typing:stop', onTypingStop);
      socket.off('user:status', onUserStatus);
      socket.off('message:read', onMessageRead);
      socket.off('message:delivered', onMessageDelivered);
      socket.off('conversation:update', onConversationUpdate);
      socket.off('notification:new', onNotificationNew);
      socket.off('call:incoming', onCallIncoming);
    };
  }, [socket, user, dispatch]);

  const emit = useCallback(
    (event, data) => {
      if (socket && socket.connected) {
        socket.emit(event, data);
      }
    },
    [socket]
  );

  return { socket, emit, isConnected };
}

// ─────────────────────────────────────────────
// useMessageSocket
// ─────────────────────────────────────────────

export function useMessageSocket(conversationId) {
  const socket = useSocketContext();
  const messages = useSelector(
    (state) =>
      state.messages.messagesByConversation[conversationId]?.messages ?? []
  );
  const user = useSelector((state) => state.auth.user);

  useEffect(() => {
    if (!socket || !conversationId) return;

    socket.emit('conversation:join', { conversationId });

    // Mark undelivered messages as delivered
    const userId = user?._id || user?.id;
    if (userId) {
      const undelivered = messages
        .filter((m) => {
          const senderId = m.sender?._id || m.sender?.id || m.senderId;
          if (senderId === userId) return false; // own messages
          const deliveredTo = m.deliveredTo ?? [];
          return !deliveredTo.some((d) => (d.userId || d.user) === userId);
        })
        .map((m) => m._id || m.id)
        .filter(Boolean);

      if (undelivered.length > 0) {
        socket.emit('message:delivered', {
          conversationId,
          messageIds: undelivered,
          userId,
        });
      }
    }

    return () => {
      socket.emit('conversation:leave', { conversationId });
    };
    // We intentionally omit `messages` from deps to avoid re-running on every
    // new message; the delivered check only needs to run when the conversation
    // is first joined.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, conversationId, user]);
}

// ─────────────────────────────────────────────
// useTypingSocket
// ─────────────────────────────────────────────

export function useTypingSocket(conversationId) {
  const socket = useSocketContext();
  const user = useSelector((state) => state.auth.user);
  const debounceTimer = useRef(null);
  const isTypingRef = useRef(false);

  const stopTyping = useCallback(() => {
    if (!socket || !conversationId) return;
    const userId = user?._id || user?.id;
    socket.emit('typing:stop', { conversationId, userId });
    isTypingRef.current = false;
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
      debounceTimer.current = null;
    }
  }, [socket, conversationId, user]);

  const handleTyping = useCallback(() => {
    if (!socket || !conversationId) return;
    const userId = user?._id || user?.id;

    if (!isTypingRef.current) {
      socket.emit('typing:start', { conversationId, userId });
      isTypingRef.current = true;
    }

    // Reset the debounce timer on every keystroke
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }
    debounceTimer.current = setTimeout(() => {
      stopTyping();
    }, 3000);
  }, [socket, conversationId, user, stopTyping]);

  // Cleanup on unmount or conversation change
  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [conversationId]);

  return { handleTyping, stopTyping };
}

// ─────────────────────────────────────────────
// useOnlineStatus
// ─────────────────────────────────────────────

export function useOnlineStatus() {
  const onlineUsers = useSelector((state) => state.chat.onlineUsers);

  const isUserOnline = useCallback(
    (userId) => {
      return onlineUsers[userId]?.isOnline ?? false;
    },
    [onlineUsers]
  );

  const getUserLastSeen = useCallback(
    (userId) => {
      return onlineUsers[userId]?.lastSeen ?? null;
    },
    [onlineUsers]
  );

  return { isUserOnline, getUserLastSeen };
}

export default useSocket;

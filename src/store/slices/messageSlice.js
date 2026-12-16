import { createSlice } from '@reduxjs/toolkit';

const defaultConversationState = {
  messages: [],
  hasMore: true,
  nextCursor: null,
  isLoading: false,
  pinnedMessages: [],
};

const initialState = {
  messagesByConversation: {},
  pendingMessages: {},
  replyingTo: null,
  editingMessage: null,
  forwardingMessage: null,
  searchQuery: '',
  searchResults: [],
  isSearching: false,
  starredMessages: [],
  error: null,
};

function ensureConversation(state, conversationId) {
  if (!state.messagesByConversation[conversationId]) {
    state.messagesByConversation[conversationId] = { ...defaultConversationState };
  }
}

const messageSlice = createSlice({
  name: 'messages',
  initialState,
  reducers: {
    setMessages(state, action) {
      const { conversationId, messages, hasMore, nextCursor } = action.payload;
      ensureConversation(state, conversationId);
      state.messagesByConversation[conversationId].messages = messages;
      state.messagesByConversation[conversationId].hasMore =
        hasMore !== undefined ? hasMore : state.messagesByConversation[conversationId].hasMore;
      state.messagesByConversation[conversationId].nextCursor =
        nextCursor !== undefined ? nextCursor : state.messagesByConversation[conversationId].nextCursor;
    },

    prependMessages(state, action) {
      const { conversationId, messages, hasMore, nextCursor } = action.payload;
      ensureConversation(state, conversationId);
      state.messagesByConversation[conversationId].messages = [
        ...messages,
        ...state.messagesByConversation[conversationId].messages,
      ];
      state.messagesByConversation[conversationId].hasMore =
        hasMore !== undefined ? hasMore : state.messagesByConversation[conversationId].hasMore;
      state.messagesByConversation[conversationId].nextCursor =
        nextCursor !== undefined ? nextCursor : state.messagesByConversation[conversationId].nextCursor;
    },

    addMessage(state, action) {
      const { conversationId, message } = action.payload;
      ensureConversation(state, conversationId);
      const exists = state.messagesByConversation[conversationId].messages.some(
        (m) => m._id === message._id || m.id === message.id
      );
      if (!exists) {
        state.messagesByConversation[conversationId].messages.push(message);
      }
    },

    updateMessage(state, action) {
      const { conversationId, messageId, changes } = action.payload;
      ensureConversation(state, conversationId);
      const messages = state.messagesByConversation[conversationId].messages;
      const index = messages.findIndex((m) => (m._id || m.id) === messageId);
      if (index !== -1) {
        messages[index] = { ...messages[index], ...changes };
      }
    },

    removeMessage(state, action) {
      const { conversationId, messageId } = action.payload;
      ensureConversation(state, conversationId);
      state.messagesByConversation[conversationId].messages = state.messagesByConversation[
        conversationId
      ].messages.filter((m) => (m._id || m.id) !== messageId);
    },

    addPendingMessage(state, action) {
      const { tempId, message } = action.payload;
      state.pendingMessages[tempId] = message;
    },

    confirmPendingMessage(state, action) {
      const { tempId, message } = action.payload;
      const pending = state.pendingMessages[tempId];
      if (pending) {
        const conversationId = pending.conversationId || message.conversationId;
        delete state.pendingMessages[tempId];
        if (conversationId) {
          ensureConversation(state, conversationId);
          const messages = state.messagesByConversation[conversationId].messages;
          const existsConfirmed = messages.some(
            (m) => (m._id || m.id) === (message._id || message.id)
          );
          if (!existsConfirmed) {
            messages.push(message);
          }
        }
      }
    },

    rejectPendingMessage(state, action) {
      const tempId = action.payload;
      delete state.pendingMessages[tempId];
    },

    setReplyingTo(state, action) {
      state.replyingTo = action.payload;
    },

    setEditingMessage(state, action) {
      state.editingMessage = action.payload;
    },

    setForwardingMessage(state, action) {
      state.forwardingMessage = action.payload;
    },

    setConversationLoading(state, action) {
      const { conversationId, isLoading } = action.payload;
      ensureConversation(state, conversationId);
      state.messagesByConversation[conversationId].isLoading = isLoading;
    },

    updateReactions(state, action) {
      const { conversationId, messageId, reactions } = action.payload;
      ensureConversation(state, conversationId);
      const messages = state.messagesByConversation[conversationId].messages;
      const index = messages.findIndex((m) => (m._id || m.id) === messageId);
      if (index !== -1) {
        messages[index] = { ...messages[index], reactions };
      }
    },

    updateReadStatus(state, action) {
      const { conversationId, messageId, userId, readAt } = action.payload;
      ensureConversation(state, conversationId);
      const messages = state.messagesByConversation[conversationId].messages;
      const index = messages.findIndex((m) => (m._id || m.id) === messageId);
      if (index !== -1) {
        const msg = messages[index];
        const readBy = msg.readBy ? [...msg.readBy] : [];
        const existingIndex = readBy.findIndex((r) => (r.userId || r.user) === userId);
        if (existingIndex !== -1) {
          readBy[existingIndex] = { ...readBy[existingIndex], readAt };
        } else {
          readBy.push({ userId, readAt });
        }
        messages[index] = { ...msg, readBy };
      }
    },

    updateDeliveredStatus(state, action) {
      const { conversationId, messageIds, userId } = action.payload;
      ensureConversation(state, conversationId);
      const messages = state.messagesByConversation[conversationId].messages;
      messageIds.forEach((messageId) => {
        const index = messages.findIndex((m) => (m._id || m.id) === messageId);
        if (index !== -1) {
          const msg = messages[index];
          const deliveredTo = msg.deliveredTo ? [...msg.deliveredTo] : [];
          if (!deliveredTo.some((d) => (d.userId || d.user) === userId)) {
            deliveredTo.push({ userId, deliveredAt: new Date().toISOString() });
          }
          messages[index] = { ...msg, deliveredTo };
        }
      });
    },

    setSearchQuery(state, action) {
      state.searchQuery = action.payload;
    },

    setSearchResults(state, action) {
      state.searchResults = action.payload;
    },

    setSearching(state, action) {
      state.isSearching = action.payload;
    },

    setStarredMessages(state, action) {
      state.starredMessages = action.payload;
    },

    toggleStarredMessage(state, action) {
      const message = action.payload;
      const id = message._id || message.id;
      const index = state.starredMessages.findIndex((m) => (m._id || m.id) === id);
      if (index !== -1) {
        state.starredMessages.splice(index, 1);
      } else {
        state.starredMessages.push(message);
      }
    },

    setPinnedMessages(state, action) {
      const { conversationId, messages } = action.payload;
      ensureConversation(state, conversationId);
      state.messagesByConversation[conversationId].pinnedMessages = messages;
    },

    clearConversation(state, action) {
      const conversationId = action.payload;
      delete state.messagesByConversation[conversationId];
    },

    setError(state, action) {
      state.error = action.payload;
    },
  },
});

export const {
  setMessages,
  prependMessages,
  addMessage,
  updateMessage,
  removeMessage,
  addPendingMessage,
  confirmPendingMessage,
  rejectPendingMessage,
  setReplyingTo,
  setEditingMessage,
  setForwardingMessage,
  setConversationLoading,
  updateReactions,
  updateReadStatus,
  updateDeliveredStatus,
  setSearchQuery,
  setSearchResults,
  setSearching,
  setStarredMessages,
  toggleStarredMessage,
  setPinnedMessages,
  clearConversation,
  setError,
} = messageSlice.actions;

export default messageSlice.reducer;

// Selectors

export const selectMessages = (conversationId) => (state) =>
  state.messages.messagesByConversation[conversationId]?.messages ?? [];

export const selectHasMore = (conversationId) => (state) =>
  state.messages.messagesByConversation[conversationId]?.hasMore ?? true;

export const selectIsLoadingMessages = (conversationId) => (state) =>
  state.messages.messagesByConversation[conversationId]?.isLoading ?? false;

export const selectReplyingTo = (state) => state.messages.replyingTo;

export const selectEditingMessage = (state) => state.messages.editingMessage;

export const selectForwardingMessage = (state) => state.messages.forwardingMessage;

export const selectPendingMessages = (conversationId) => (state) => {
  const pending = state.messages.pendingMessages;
  return Object.entries(pending)
    .filter(([, msg]) => msg.conversationId === conversationId)
    .map(([tempId, msg]) => ({ ...msg, tempId, isPending: true }));
};

export const selectAllMessages = (conversationId) => (state) => {
  const confirmed =
    state.messages.messagesByConversation[conversationId]?.messages ?? [];
  const pending = Object.entries(state.messages.pendingMessages)
    .filter(([, msg]) => msg.conversationId === conversationId)
    .map(([tempId, msg]) => ({ ...msg, tempId, isPending: true }));

  const combined = [...confirmed, ...pending];

  combined.sort((a, b) => {
    const timeA = new Date(a.createdAt || a.timestamp || 0).getTime();
    const timeB = new Date(b.createdAt || b.timestamp || 0).getTime();
    return timeA - timeB;
  });

  return combined;
};

export const selectStarredMessages = (state) => state.messages.starredMessages;

export const selectSearchQuery = (state) => state.messages.searchQuery;

export const selectSearchResults = (state) => state.messages.searchResults;

export const selectIsSearching = (state) => state.messages.isSearching;

export const selectPinnedMessages = (conversationId) => (state) =>
  state.messages.messagesByConversation[conversationId]?.pinnedMessages ?? [];

export const selectMessageError = (state) => state.messages.error;

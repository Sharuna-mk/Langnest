import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  conversations: [],
  selectedConversation: null,
  isLoadingConversations: false,
  searchQuery: '',
  activeTab: 'all',
  typingUsers: {},
  onlineUsers: {},
  messageRequests: [],
  error: null,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setConversations(state, action) {
      state.conversations = action.payload;
    },

    addConversation(state, action) {
      state.conversations.unshift(action.payload);
    },

    updateConversation(state, action) {
      const { id, changes } = action.payload;
      const index = state.conversations.findIndex((c) => c.id === id);
      if (index !== -1) {
        state.conversations[index] = { ...state.conversations[index], ...changes };
      }
      if (state.selectedConversation && state.selectedConversation.id === id) {
        state.selectedConversation = { ...state.selectedConversation, ...changes };
      }
    },

    removeConversation(state, action) {
      const id = action.payload;
      state.conversations = state.conversations.filter((c) => c.id !== id);
      if (state.selectedConversation && state.selectedConversation.id === id) {
        state.selectedConversation = null;
      }
    },

    setSelectedConversation(state, action) {
      state.selectedConversation = action.payload;
    },

    setSearchQuery(state, action) {
      state.searchQuery = action.payload;
    },

    setActiveTab(state, action) {
      state.activeTab = action.payload;
    },

    setTyping(state, action) {
      const { conversationId, userId, isTyping } = action.payload;
      if (!state.typingUsers[conversationId]) {
        state.typingUsers[conversationId] = [];
      }
      const currentTyping = state.typingUsers[conversationId];
      if (isTyping) {
        if (!currentTyping.includes(userId)) {
          state.typingUsers[conversationId] = [...currentTyping, userId];
        }
      } else {
        state.typingUsers[conversationId] = currentTyping.filter((id) => id !== userId);
      }
    },

    setUserOnline(state, action) {
      const { userId, isOnline, lastSeen } = action.payload;
      state.onlineUsers[userId] = { isOnline, lastSeen };
    },

    updateUnreadCount(state, action) {
      const { conversationId, count } = action.payload;
      const index = state.conversations.findIndex((c) => c.id === conversationId);
      if (index !== -1) {
        state.conversations[index] = {
          ...state.conversations[index],
          unreadCount: count,
        };
      }
    },

    resetUnreadCount(state, action) {
      const conversationId = action.payload;
      const index = state.conversations.findIndex((c) => c.id === conversationId);
      if (index !== -1) {
        state.conversations[index] = {
          ...state.conversations[index],
          unreadCount: 0,
        };
      }
    },

    updateLastMessage(state, action) {
      const { conversationId, message } = action.payload;
      const index = state.conversations.findIndex((c) => c.id === conversationId);
      if (index !== -1) {
        state.conversations[index] = {
          ...state.conversations[index],
          latestMessage: message,
        };
      }
      if (state.selectedConversation && state.selectedConversation.id === conversationId) {
        state.selectedConversation = {
          ...state.selectedConversation,
          latestMessage: message,
        };
      }
    },

    setMessageRequests(state, action) {
      state.messageRequests = action.payload;
    },

    addMessageRequest(state, action) {
      state.messageRequests.unshift(action.payload);
    },

    updateConversationPinned(state, action) {
      const { id, isPinned } = action.payload;
      const index = state.conversations.findIndex((c) => c.id === id);
      if (index !== -1) {
        state.conversations[index] = { ...state.conversations[index], isPinned };
      }
      if (state.selectedConversation && state.selectedConversation.id === id) {
        state.selectedConversation = { ...state.selectedConversation, isPinned };
      }
    },

    updateConversationArchived(state, action) {
      const { id, isArchived } = action.payload;
      const index = state.conversations.findIndex((c) => c.id === id);
      if (index !== -1) {
        state.conversations[index] = { ...state.conversations[index], isArchived };
      }
      if (state.selectedConversation && state.selectedConversation.id === id) {
        state.selectedConversation = { ...state.selectedConversation, isArchived };
      }
    },

    setLoading(state, action) {
      state.isLoadingConversations = action.payload;
    },

    setError(state, action) {
      state.error = action.payload;
    },
  },
});

export const {
  setConversations,
  addConversation,
  updateConversation,
  removeConversation,
  setSelectedConversation,
  setSearchQuery,
  setActiveTab,
  setTyping,
  setUserOnline,
  updateUnreadCount,
  resetUnreadCount,
  updateLastMessage,
  setMessageRequests,
  addMessageRequest,
  updateConversationPinned,
  updateConversationArchived,
  setLoading,
  setError,
} = chatSlice.actions;

// Selectors

export const selectAllConversations = (state) => {
  const conversations = [...state.chat.conversations];
  return conversations.sort((a, b) => {
    const aTime = a.latestMessage?.createdAt ? new Date(a.latestMessage.createdAt).getTime() : 0;
    const bTime = b.latestMessage?.createdAt ? new Date(b.latestMessage.createdAt).getTime() : 0;
    return bTime - aTime;
  });
};

export const selectSelectedConversation = (state) => state.chat.selectedConversation;

export const selectFilteredConversations = (state) => {
  const { conversations, activeTab, searchQuery } = state.chat;
  const query = searchQuery.trim().toLowerCase();

  let filtered = [...conversations];

  switch (activeTab) {
    case 'unread':
      filtered = filtered.filter((c) => (c.unreadCount || 0) > 0);
      break;
    case 'archived':
      filtered = filtered.filter((c) => c.isArchived === true);
      break;
    case 'pinned':
      filtered = filtered.filter((c) => c.isPinned === true);
      break;
    case 'all':
    default:
      filtered = filtered.filter((c) => !c.isArchived);
      break;
  }

  if (query) {
    filtered = filtered.filter((c) => {
      const nameMatch = c.name?.toLowerCase().includes(query);
      const lastMessageMatch = c.latestMessage?.content?.toLowerCase().includes(query);
      return nameMatch || lastMessageMatch;
    });
  }

  return filtered.sort((a, b) => {
    const aTime = a.latestMessage?.createdAt ? new Date(a.latestMessage.createdAt).getTime() : 0;
    const bTime = b.latestMessage?.createdAt ? new Date(b.latestMessage.createdAt).getTime() : 0;
    return bTime - aTime;
  });
};

export const selectUnreadTotal = (state) =>
  state.chat.conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);

export const selectTypingUsers = (conversationId) => (state) =>
  state.chat.typingUsers[conversationId] || [];

export const selectIsUserOnline = (userId) => (state) =>
  state.chat.onlineUsers[userId]?.isOnline || false;

export const selectMessageRequests = (state) => state.chat.messageRequests;

export default chatSlice.reducer;

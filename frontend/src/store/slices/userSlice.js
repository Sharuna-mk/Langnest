// === FILE: userSlice.js ===

import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  searchResults: [],
  searchQuery: '',
  isSearching: false,
  suggestedUsers: [],
  viewedProfile: null,
  followers: { data: [], isLoading: false, hasMore: false },
  following: { data: [], isLoading: false, hasMore: false },
  connections: { data: [], isLoading: false, hasMore: false },
  connectionRequests: [],
  onlineStatuses: {},
  error: null,
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setSearchResults(state, action) {
      state.searchResults = action.payload;
    },
    setSearchQuery(state, action) {
      state.searchQuery = action.payload;
    },
    setSearching(state, action) {
      state.isSearching = action.payload;
    },
    setSuggestedUsers(state, action) {
      state.suggestedUsers = action.payload;
    },
    setViewedProfile(state, action) {
      state.viewedProfile = action.payload;
    },
    setFollowers(state, action) {
      state.followers = { ...state.followers, ...action.payload };
    },
    setFollowing(state, action) {
      state.following = { ...state.following, ...action.payload };
    },
    setConnections(state, action) {
      state.connections = { ...state.connections, ...action.payload };
    },
    setConnectionRequests(state, action) {
      state.connectionRequests = action.payload;
    },
    updateFollowStatus(state, action) {
      const { userId, isFollowing } = action.payload;

      if (state.viewedProfile && state.viewedProfile.id === userId) {
        state.viewedProfile = { ...state.viewedProfile, isFollowing };
      }

      state.searchResults = state.searchResults.map((user) =>
        user.id === userId ? { ...user, isFollowing } : user
      );

      state.suggestedUsers = state.suggestedUsers.map((user) =>
        user.id === userId ? { ...user, isFollowing } : user
      );

      if (!isFollowing) {
        state.following.data = state.following.data.filter(
          (user) => user.id !== userId
        );
      }
    },
    updateConnectionStatus(state, action) {
      const { userId, status } = action.payload;

      if (state.viewedProfile && state.viewedProfile.id === userId) {
        state.viewedProfile = { ...state.viewedProfile, connectionStatus: status };
      }

      state.searchResults = state.searchResults.map((user) =>
        user.id === userId ? { ...user, connectionStatus: status } : user
      );

      state.suggestedUsers = state.suggestedUsers.map((user) =>
        user.id === userId ? { ...user, connectionStatus: status } : user
      );

      if (status === 'none' || status === 'rejected') {
        state.connections.data = state.connections.data.filter(
          (user) => user.id !== userId
        );
        state.connectionRequests = state.connectionRequests.filter(
          (req) => req.userId !== userId && req.id !== userId
        );
      }
    },
    setUserOnlineStatus(state, action) {
      const { userId, isOnline, lastSeen } = action.payload;
      state.onlineStatuses[userId] = { isOnline, lastSeen };
    },
    setError(state, action) {
      state.error = action.payload;
    },
  },
});

export const {
  setSearchResults,
  setSearchQuery,
  setSearching,
  setSuggestedUsers,
  setViewedProfile,
  setFollowers,
  setFollowing,
  setConnections,
  setConnectionRequests,
  updateFollowStatus,
  updateConnectionStatus,
  setUserOnlineStatus,
  setError,
} = userSlice.actions;

export default userSlice.reducer;

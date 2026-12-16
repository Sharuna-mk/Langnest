import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  token: null,
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action) {
      const { token, user } = action.payload;
      state.token = token;
      state.user = user;
      state.isAuthenticated = true;
      state.error = null;
    },
    setUser(state, action) {
      state.user = action.payload;
    },
    updateUserField(state, action) {
      const { field, value } = action.payload;
      if (state.user) {
        state.user[field] = value;
      }
    },
    logout(state) {
      state.token = null;
      state.user = null;
      state.isAuthenticated = false;
      state.isLoading = false;
      state.error = null;
    },
    setLoading(state, action) {
      state.isLoading = action.payload;
    },
    setError(state, action) {
      state.error = action.payload;
    },
    updateOnlineStatus(state, action) {
      const { userId, isOnline, lastSeen } = action.payload;
      if (state.user && state.user._id === userId) {
        state.user.onlineStatus = isOnline;
        if (lastSeen !== undefined) {
          state.user.lastSeen = lastSeen;
        }
      }
    },
    addFollower(state, action) {
      if (state.user) {
        if (!state.user.followers) {
          state.user.followers = [];
        }
        const userId = action.payload;
        if (!state.user.followers.includes(userId)) {
          state.user.followers.push(userId);
        }
      }
    },
    removeFollower(state, action) {
      if (state.user && state.user.followers) {
        const userId = action.payload;
        state.user.followers = state.user.followers.filter((id) => id !== userId);
      }
    },
    addFollowing(state, action) {
      if (state.user) {
        if (!state.user.following) {
          state.user.following = [];
        }
        const userId = action.payload;
        if (!state.user.following.includes(userId)) {
          state.user.following.push(userId);
        }
      }
    },
    removeFollowing(state, action) {
      if (state.user && state.user.following) {
        const userId = action.payload;
        state.user.following = state.user.following.filter((id) => id !== userId);
      }
    },
    addConnection(state, action) {
      if (state.user) {
        if (!state.user.connections) {
          state.user.connections = [];
        }
        const userId = action.payload;
        if (!state.user.connections.includes(userId)) {
          state.user.connections.push(userId);
        }
      }
    },
    removeConnection(state, action) {
      if (state.user && state.user.connections) {
        const userId = action.payload;
        state.user.connections = state.user.connections.filter((id) => id !== userId);
      }
    },
  },
});

export const {
  setCredentials,
  setUser,
  updateUserField,
  logout,
  setLoading,
  setError,
  updateOnlineStatus,
  addFollower,
  removeFollower,
  addFollowing,
  removeFollowing,
  addConnection,
  removeConnection,
} = authSlice.actions;

export const selectCurrentUser = (state) => state.auth.user;
export const selectToken = (state) => state.auth.token;
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;
export const selectIsLoading = (state) => state.auth.isLoading;

export default authSlice.reducer;

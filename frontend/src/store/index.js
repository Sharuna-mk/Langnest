import { configureStore } from '@reduxjs/toolkit';
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist';
// redux-persist/lib/storage CJS doesn't resolve cleanly in Vite ESM — use a
// direct localStorage wrapper instead to avoid "getItem is not a function".
const storage = {
  getItem: (key) => Promise.resolve(window.localStorage.getItem(key)),
  setItem: (key, value) => Promise.resolve(window.localStorage.setItem(key, value)),
  removeItem: (key) => Promise.resolve(window.localStorage.removeItem(key)),
};
import { useDispatch, useSelector } from 'react-redux';

import authReducer from './slices/authSlice';
import chatReducer from './slices/chatSlice';
import messageReducer from './slices/messageSlice';
import userReducer from './slices/userSlice';
import notificationReducer from './slices/notificationSlice';
import socketReducer from './slices/socketSlice';
import { baseApi } from './api/baseApi';

/** @type {import('redux-persist').PersistConfig} */
const authPersistConfig = {
  key: 'auth',
  storage,
  whitelist: ['token', 'user'],
};

const persistedAuthReducer = persistReducer(authPersistConfig, authReducer);

export const store = configureStore({
  reducer: {
    auth: persistedAuthReducer,
    chat: chatReducer,
    message: messageReducer,
    user: userReducer,
    notification: notificationReducer,
    socket: socketReducer,
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }).concat(baseApi.middleware),
});

export const persistor = persistStore(store);

export default store;

/**
 * @typedef {ReturnType<typeof store.getState>} RootState
 * @typedef {typeof store.dispatch} AppDispatch
 */

/** @returns {AppDispatch} */
export const useAppDispatch = () => useDispatch();

/**
 * @template T
 * @param {(state: RootState) => T} selector
 * @returns {T}
 */
export const useAppSelector = (selector) => useSelector(selector);

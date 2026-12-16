import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  isConnected: false,
  socketId: null,
  connectionAttempts: 0,
  lastConnectedAt: null,
  error: null,
}

const socketSlice = createSlice({
  name: 'socket',
  initialState,
  reducers: {
    setConnected: (state, { payload }) => {
      state.isConnected = payload.isConnected
      state.socketId = payload.socketId ?? null
      if (payload.isConnected) {
        state.connectionAttempts = 0
        state.error = null
      }
    },
    setConnectionAttempts: (state, { payload }) => {
      state.connectionAttempts = payload
    },
    setLastConnected: (state, { payload }) => {
      state.lastConnectedAt = payload
    },
    setSocketError: (state, { payload }) => {
      state.error = payload
    },
    disconnect: (state) => {
      state.isConnected = false
      state.socketId = null
    },
  },
})

export const { setConnected, setConnectionAttempts, setLastConnected, setSocketError, disconnect } =
  socketSlice.actions

export const selectIsSocketConnected = (state) => state.socket.isConnected
export const selectSocketId = (state) => state.socket.socketId

export default socketSlice.reducer

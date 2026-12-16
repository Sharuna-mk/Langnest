import { useContext } from 'react'
import { SocketActionsContext, SocketContext } from './socketContexts'

export const useSocket = () => useContext(SocketContext)
export const useSocketActions = () => useContext(SocketActionsContext)
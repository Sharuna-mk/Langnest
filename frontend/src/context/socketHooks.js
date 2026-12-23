import { useContext, useSyncExternalStore } from 'react'
import { SocketActionsContext, SocketContext } from './socketContexts'

export const useSocket = () => {
  const store = useContext(SocketContext)
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
}
export const useSocketActions = () => useContext(SocketActionsContext)
import { useCallback, useEffect, useMemo, useRef } from "react";
import { io } from "socket.io-client";
import { socketURL } from "../services/baseUrl";
import { SocketActionsContext, SocketContext } from './socketContexts';

export const SocketProvider = ({ children }) => {
  const socketRef = useRef(null);
  const listenersRef = useRef(new Set());

  const subscribe = useCallback((listener) => {
    listenersRef.current.add(listener);
    return () => listenersRef.current.delete(listener);
  }, []);

  const getSnapshot = useCallback(() => socketRef.current, []);

  const notifySubscribers = useCallback(() => {
    listenersRef.current.forEach((listener) => listener());
  }, []);

  const connectSocket = useCallback((token) => {
    socketRef.current?.disconnect();
    const newSocket = io(socketURL, {
      transports: ["websocket"],
      auth: { token },
    });
    socketRef.current = newSocket;
    notifySubscribers();
  }, [notifySubscribers]);

  const disconnectSocket = useCallback(() => {
    socketRef.current?.disconnect();
    socketRef.current = null;
    notifySubscribers();
  }, [notifySubscribers]);

  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (token) connectSocket(token);
    return () => {
      socketRef.current?.disconnect();
      socketRef.current = null;
      notifySubscribers();
    };
  }, [connectSocket, notifySubscribers]);

  const socketStore = useMemo(() => ({ subscribe, getSnapshot }), [getSnapshot, subscribe]);
  const socketActions = useMemo(() => ({ connectSocket, disconnectSocket }), [connectSocket, disconnectSocket]);

  return (
    <SocketActionsContext.Provider value={socketActions}>
      <SocketContext.Provider value={socketStore}>{children}</SocketContext.Provider>
    </SocketActionsContext.Provider>
  );
};


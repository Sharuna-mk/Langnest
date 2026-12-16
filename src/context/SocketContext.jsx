import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { baseURL } from "../services/baseUrl";
import { SocketActionsContext, SocketContext } from './socketContexts';

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  const connectSocket = useCallback((token) => {
    socketRef.current?.disconnect();
    const newSocket = io(baseURL, {
      transports: ["websocket"],
      auth: { token },
    });
    socketRef.current = newSocket;
    setSocket(newSocket);
  }, []);

  const disconnectSocket = useCallback(() => {
    socketRef.current?.disconnect();
    socketRef.current = null;
    setSocket(null);
  }, []);

  return (
    <SocketActionsContext.Provider value={{ connectSocket, disconnectSocket }}>
      <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>
    </SocketActionsContext.Provider>
  );
};


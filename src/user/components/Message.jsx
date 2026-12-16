import React, { useEffect, useState } from 'react';
import Rightside from './Message/Rightside';
import Leftside from './Message/Leftside';
import { useSocket, useSocketActions } from '../../context/socketHooks';
import { useContext } from 'react';
import { shareContext } from '../../context/SearchContextShare';


function Message() {
  const [selectedChat, setSelectedChat] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState({});
  const socket = useSocket();
  const { connectSocket, disconnectSocket } = useSocketActions();
  const { setUserChat } = useContext(shareContext);

  const handleChatUpdated = (chat) => {
    setUserChat((chats) => chats.map((item) => item._id === chat._id ? chat : item));
  };

  const handleChatRead = (chatId) => {
    setUserChat((chats) => chats.map((chat) => chat._id === chatId ? { ...chat, unreadCount: 0 } : chat));
  };

  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (!token) return undefined;
    connectSocket(token);
    return disconnectSocket;
  }, [connectSocket, disconnectSocket]);

  useEffect(() => {
    if (!socket) return undefined;

    const handleOnlineUsers = (userIds) => {
      setOnlineUsers(Object.fromEntries(userIds.map((id) => [String(id), true])));
    };
    const handleUserStatus = ({ userId, isOnline }) => {
      setOnlineUsers((users) => ({ ...users, [String(userId)]: isOnline }));
    };

    socket.on('online-users', handleOnlineUsers);
    socket.on('user-status', handleUserStatus);
    return () => {
      socket.off('online-users', handleOnlineUsers);
      socket.off('user-status', handleUserStatus);
    };
  }, [socket]);

  return (
    <div className="h-[calc(100dvh-56px)] w-full min-w-0 sm:h-[calc(100dvh-48px)] sm:px-4 sm:py-6 md:h-screen">
      <div className="grid h-full min-h-0 w-full min-w-0 grid-cols-1 overflow-hidden border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-950 md:grid-cols-[320px_minmax(0,1fr)] md:rounded-xl">
        <Leftside selectedChat={selectedChat} setSelectedChat={setSelectedChat} onlineUsers={onlineUsers} />
        <Rightside selectedChat={selectedChat} setSelectedChat={setSelectedChat} onlineUsers={onlineUsers} onChatUpdated={handleChatUpdated} onChatRead={handleChatRead} />
      </div>
    </div>
  );
}

export default Message;

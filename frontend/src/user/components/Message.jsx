import React, { useCallback, useContext, useEffect, useState } from 'react';
import Rightside from './Message/Rightside';
import Leftside from './Message/Leftside';
import { useSocket } from '../../context/socketHooks';
import { useLocation } from 'react-router-dom';
import { toast, Toaster } from 'sonner';
import { shareContext } from '../../context/SearchContextShare';


function Message() {
  const [selectedChat, setSelectedChat] = useState();
  const [onlineUsers, setOnlineUsers] = useState({});
  const socket = useSocket();
  const { userChat, setUserChat } = useContext(shareContext);
  const location = useLocation();
  const routedChat = userChat.find((item) => String(item._id) === String(location.state?.openChatId))
  const activeChat = selectedChat === undefined ? routedChat || null : selectedChat

  const handleChatUpdated = (chat) => {
    setUserChat((chats) => chats.map((item) => item._id === chat._id ? chat : item));
  };

  // Block flags change from my own actions and from the other person's, so keep the list and the open chat in step
  const handleChatFlags = useCallback((chatId, flags) => {
    setUserChat((chats) => chats.map((chat) => String(chat._id) === String(chatId) ? { ...chat, ...flags } : chat));
    setSelectedChat((current) => current && String(current._id) === String(chatId) ? { ...current, ...flags } : current);
  }, [setUserChat]);

  // The chat is gone for me (I left, or the admin removed me)
  const handleChatRemoved = useCallback((chatId) => {
    setUserChat((chats) => chats.filter((chat) => String(chat._id) !== String(chatId)));
    setSelectedChat((current) => current && String(current._id) === String(chatId) ? null : current);
  }, [setUserChat]);

  const handleChatRead = (chatId) => {
    setUserChat((chats) => chats.map((chat) => chat._id === chatId ? { ...chat, unreadCount: 0 } : chat));
  };

  useEffect(() => {
    if (!socket) return undefined;

    const handleOnlineUsers = (userIds) => {
      setOnlineUsers(Object.fromEntries(userIds.map((id) => [String(id), true])));
    };
    const handleUserStatus = ({ userId, isOnline }) => {
      setOnlineUsers((users) => ({ ...users, [String(userId)]: isOnline }));
    };

    const handleChatBlocked = ({ chatId }) => handleChatFlags(chatId, { isBlocked: true, blockedByMe: false });
    const handleChatUnblocked = ({ chatId }) => handleChatFlags(chatId, { isBlocked: false, blockedByMe: false });

    const handleMemberRemoved = ({ chatId, userId, left }) => {
      const myId = JSON.parse(sessionStorage.getItem('userDetails') || '{}')._id;
      if (String(userId) === String(myId)) {
        handleChatRemoved(chatId);
        if (!left) toast.info('You were removed from a group');
        return;
      }
      const dropUser = (chat) => String(chat._id) === String(chatId)
        ? { ...chat, users: (chat.users || []).filter((user) => String(user._id) !== String(userId)) }
        : chat;
      setUserChat((chats) => chats.map(dropUser));
      setSelectedChat((current) => current ? dropUser(current) : current);
    };
    const handleGroupUpdated = (chat) => {
      if (!chat?._id) return;
      setUserChat((chats) => chats.map((item) => String(item._id) === String(chat._id) ? { ...item, ...chat } : item));
      setSelectedChat((current) => current && String(current._id) === String(chat._id) ? { ...current, ...chat } : current);
    };

    socket.on('group-member-removed', handleMemberRemoved);
    socket.on('group-updated', handleGroupUpdated);
    socket.on('chat-blocked', handleChatBlocked);
    socket.on('chat-unblocked', handleChatUnblocked);
    socket.on('online-users', handleOnlineUsers);
    socket.on('user-status', handleUserStatus);
    return () => {
      socket.off('group-member-removed', handleMemberRemoved);
      socket.off('group-updated', handleGroupUpdated);
      socket.off('chat-blocked', handleChatBlocked);
      socket.off('chat-unblocked', handleChatUnblocked);
      socket.off('online-users', handleOnlineUsers);
      socket.off('user-status', handleUserStatus);
    };
  }, [socket, handleChatFlags, handleChatRemoved, setUserChat]);

  return (
    <>
    <Toaster position="top-center" richColors />
    <div className="h-[calc(100dvh-56px)] w-full min-w-0 sm:h-[calc(100dvh-48px)] sm:px-4 sm:py-6 md:h-screen">
      <div className="grid h-full min-h-0 w-full min-w-0 grid-cols-1 overflow-hidden border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-950 md:grid-cols-[320px_minmax(0,1fr)] md:rounded-xl">
        <Leftside selectedChat={activeChat} setSelectedChat={setSelectedChat} onlineUsers={onlineUsers} />
        <Rightside selectedChat={activeChat} setSelectedChat={setSelectedChat} onlineUsers={onlineUsers} onChatUpdated={handleChatUpdated} onChatRead={handleChatRead} onChatFlags={handleChatFlags} onChatRemoved={handleChatRemoved} />
      </div>
    </div>
    </>
  );
}

export default Message;

import React, { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { formatDistanceToNowStrict } from 'date-fns';
import Avatar from '../ui/Avatar';
import { Skeleton } from '../ui/Skeleton';
import {
  selectFilteredConversations,
  selectSelectedConversation,
  selectMessageRequests,
  setSelectedConversation,
  resetUnreadCount,
  setSearchQuery,
  setActiveTab,
} from '../../../store/slices/chatSlice';
import { selectCurrentUser } from '../../../store/slices/authSlice';
import {
  useGetConversationsQuery,
  useMarkAsReadMutation,
} from '../../../store/api/chatApi';

// ─── helpers ────────────────────────────────────────────────────────────────

function formatRelativeTime(dateStr) {
  if (!dateStr) return '';
  try {
    const distance = formatDistanceToNowStrict(new Date(dateStr), {
      addSuffix: false,
    });
    // Condense: "2 minutes" → "2m", "5 hours" → "5h", "3 days" → "3d", etc.
    return distance
      .replace(/ seconds?/, 's')
      .replace(/ minutes?/, 'm')
      .replace(/ hours?/, 'h')
      .replace(/ days?/, 'd')
      .replace(/ weeks?/, 'w')
      .replace(/ months?/, 'mo')
      .replace(/ years?/, 'y')
      .replace(/^(\d+)(\w+)$/, '$1$2');
  } catch {
    return '';
  }
}

function getOtherParticipant(conversation, currentUserId) {
  if (!conversation?.participants) return null;
  return conversation.participants.find((p) => {
    const id = p._id || p.id || p;
    return String(id) !== String(currentUserId);
  });
}

function getDisplayName(conversation, currentUser) {
  if (conversation?.isGroupChat) return conversation.name || 'Group';
  const other = getOtherParticipant(conversation, currentUser?._id);
  if (!other) return 'Unknown';
  return other.fullName || other.username || other.name || 'Unknown';
}

function getAvatarSrc(conversation, currentUser) {
  if (conversation?.isGroupChat) return conversation.avatar || null;
  const other = getOtherParticipant(conversation, currentUser?._id);
  return other?.profilePicture || other?.avatar || null;
}

function getParticipantId(conversation, currentUser) {
  if (conversation?.isGroupChat) return null;
  const other = getOtherParticipant(conversation, currentUser?._id);
  return other?._id || other?.id || null;
}

// ─── Tab config ──────────────────────────────────────────────────────────────

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'archived', label: 'Archived' },
  { key: 'pinned', label: 'Pinned' },
];

const EMPTY_STATE_MESSAGES = {
  all: {
    icon: '💬',
    title: 'No conversations yet',
    subtitle: 'Start a new message to connect with someone.',
  },
  unread: {
    icon: '✅',
    title: "You're all caught up",
    subtitle: 'No unread conversations.',
  },
  archived: {
    icon: '🗂️',
    title: 'No archived chats',
    subtitle: 'Archived conversations will appear here.',
  },
  pinned: {
    icon: '📌',
    title: 'No pinned chats',
    subtitle: 'Pin important conversations to find them quickly.',
  },
};

// ─── ConversationSkeleton ────────────────────────────────────────────────────

function ConversationSkeleton() {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Skeleton className="w-11 h-11 rounded-full flex-shrink-0" />
      <div className="flex-1 min-w-0 space-y-2">
        <div className="flex justify-between">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-3 w-10" />
        </div>
        <Skeleton className="h-3 w-48" />
      </div>
    </div>
  );
}

// ─── ConversationItem ────────────────────────────────────────────────────────

function ConversationItem({ conversation, currentUser, isSelected, typingUsers, onlineUsers, onClick }) {
  const conversationId = conversation._id || conversation.id;
  const isGroupChat = conversation?.isGroupChat;

  const displayName = getDisplayName(conversation, currentUser);
  const avatarSrc = getAvatarSrc(conversation, currentUser);
  const participantId = getParticipantId(conversation, currentUser);

  const isOnline = isGroupChat
    ? false
    : participantId
    ? onlineUsers?.[participantId]?.isOnline || false
    : false;

  const typingList = typingUsers?.[conversationId] || [];
  const someoneTyping = typingList.length > 0;

  const latestMessage = conversation.latestMessage;
  const isSentByMe =
    latestMessage?.sender === currentUser?._id ||
    latestMessage?.sender?._id === currentUser?._id;

  let messagePreview = '';
  if (someoneTyping) {
    messagePreview = null; // handled separately
  } else if (latestMessage?.content) {
    messagePreview = isSentByMe
      ? `You: ${latestMessage.content}`
      : latestMessage.content;
  } else if (latestMessage?.attachments?.length) {
    messagePreview = isSentByMe ? 'You: sent an attachment' : 'Sent an attachment';
  } else {
    messagePreview = 'No messages yet';
  }

  const timestamp = latestMessage?.createdAt
    ? formatRelativeTime(latestMessage.createdAt)
    : '';

  const unreadCount = conversation.unreadCount || 0;
  const isPinned = conversation.isPinned;
  const isMuted = conversation.isMuted;

  return (
    <button
      type="button"
      onClick={() => onClick(conversation)}
      className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
        ${isSelected
          ? 'bg-gray-800 dark:bg-gray-700'
          : 'hover:bg-gray-100 dark:hover:bg-gray-800/60'}
      `}
    >
      {/* Avatar + online indicator */}
      <div className="relative flex-shrink-0">
        <Avatar
          src={avatarSrc}
          alt={displayName}
          size="md"
          className={isSelected ? 'ring-2 ring-blue-400' : ''}
        />
        {isOnline && (
          <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white dark:border-gray-900 rounded-full" />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <span
            className={`font-semibold truncate text-sm leading-tight ${
              isSelected
                ? 'text-white'
                : 'text-gray-900 dark:text-gray-100'
            }`}
          >
            {displayName}
          </span>

          <div className="flex items-center gap-1 flex-shrink-0">
            {isPinned && (
              <span className="text-xs text-gray-400 dark:text-gray-500" title="Pinned">
                📌
              </span>
            )}
            {isMuted && (
              <span className="text-xs text-gray-400 dark:text-gray-500" title="Muted">
                🔕
              </span>
            )}
            {timestamp && (
              <span
                className={`text-xs ${
                  isSelected
                    ? 'text-gray-300'
                    : unreadCount > 0
                    ? 'text-blue-500 font-semibold'
                    : 'text-gray-400 dark:text-gray-500'
                }`}
              >
                {timestamp}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-1 mt-0.5">
          {someoneTyping ? (
            <span className="text-xs italic text-green-500 truncate">typing...</span>
          ) : (
            <span
              className={`text-xs truncate ${
                isSelected
                  ? 'text-gray-300'
                  : unreadCount > 0
                  ? 'text-gray-700 dark:text-gray-200 font-medium'
                  : 'text-gray-500 dark:text-gray-400'
              }`}
            >
              {messagePreview}
            </span>
          )}

          {unreadCount > 0 && (
            <span className="flex-shrink-0 min-w-[1.25rem] h-5 px-1 bg-blue-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

// ─── NewConversationModal ────────────────────────────────────────────────────

function NewConversationModal({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">New Message</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors text-xl leading-none"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Search for a user to start a conversation.
        </p>
        {/* Placeholder — real implementation would wire up user search + accessChat mutation */}
        <input
          type="text"
          placeholder="Search users..."
          className="mt-4 w-full px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          autoFocus
        />
        <div className="mt-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── MessageRequestsBanner ───────────────────────────────────────────────────

function MessageRequestsBanner({ count, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors"
    >
      <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200">
        <span>📨</span>
        <span>Message Requests</span>
      </div>
      <span className="bg-blue-500 text-white text-xs font-bold rounded-full min-w-[1.25rem] h-5 px-1 flex items-center justify-center">
        {count > 99 ? '99+' : count}
      </span>
    </button>
  );
}

// ─── ConversationList ────────────────────────────────────────────────────────

export default function ConversationList() {
  const dispatch = useDispatch();
  const currentUser = useSelector(selectCurrentUser);
  const filteredConversations = useSelector(selectFilteredConversations);
  const selectedConversation = useSelector(selectSelectedConversation);
  const messageRequests = useSelector(selectMessageRequests);
  const activeTab = useSelector((state) => state.chat.activeTab);
  const searchQuery = useSelector((state) => state.chat.searchQuery);
  const typingUsers = useSelector((state) => state.chat.typingUsers);
  const onlineUsers = useSelector((state) => state.chat.onlineUsers);

  const [showModal, setShowModal] = useState(false);
  const [showRequests, setShowRequests] = useState(false);

  const { isLoading } = useGetConversationsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  const [markAsRead] = useMarkAsReadMutation();

  // Escape key to deselect
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && selectedConversation) {
        dispatch(setSelectedConversation(null));
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dispatch, selectedConversation]);

  const handleSelectConversation = useCallback(
    (conversation) => {
      const id = conversation._id || conversation.id;
      dispatch(setSelectedConversation(conversation));
      dispatch(resetUnreadCount(id));
      markAsRead(id).catch(() => {});
    },
    [dispatch, markAsRead]
  );

  const handleTabChange = useCallback(
    (tab) => {
      dispatch(setActiveTab(tab));
    },
    [dispatch]
  );

  const handleSearchChange = useCallback(
    (e) => {
      dispatch(setSearchQuery(e.target.value));
    },
    [dispatch]
  );

  const selectedId = selectedConversation?._id || selectedConversation?.id;
  const emptyState = EMPTY_STATE_MESSAGES[activeTab] || EMPTY_STATE_MESSAGES.all;

  return (
    <>
      {showModal && <NewConversationModal onClose={() => setShowModal(false)} />}

      <div className="flex flex-col h-full bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 select-none">

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-4 pt-5 pb-3 flex-shrink-0">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
            Messages
          </h1>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            title="New message"
            aria-label="Compose new message"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
          </button>
        </div>

        {/* ── Search bar ── */}
        <div className="px-4 pb-3 flex-shrink-0">
          <div className="relative">
            <span className="absolute inset-y-0 left-3 flex items-center text-gray-400 pointer-events-none">
              <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <circle cx="11" cy="11" r="8" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35" />
              </svg>
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Search conversations..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 border border-transparent focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => dispatch(setSearchQuery(''))}
                className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* ── Tab bar ── */}
        <div className="flex px-2 pb-1 gap-1 flex-shrink-0 border-b border-gray-100 dark:border-gray-800">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabChange(tab.key)}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                ${activeTab === tab.key
                  ? 'bg-blue-500 text-white shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── Message requests banner ── */}
        {messageRequests.length > 0 && activeTab === 'all' && (
          <MessageRequestsBanner
            count={messageRequests.length}
            onClick={() => setShowRequests((v) => !v)}
          />
        )}

        {/* ── Conversation list ── */}
        <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-200 dark:scrollbar-thumb-gray-700 scrollbar-track-transparent">
          {isLoading ? (
            // Loading skeleton — 3 items
            <div className="py-2">
              <ConversationSkeleton />
              <ConversationSkeleton />
              <ConversationSkeleton />
            </div>
          ) : filteredConversations.length === 0 ? (
            // Empty state
            <div className="flex flex-col items-center justify-center h-full py-16 px-6 text-center">
              <span className="text-4xl mb-3">{emptyState.icon}</span>
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1">
                {emptyState.title}
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
                {emptyState.subtitle}
              </p>
              {activeTab === 'all' && (
                <button
                  type="button"
                  onClick={() => setShowModal(true)}
                  className="mt-4 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-500 hover:bg-blue-600 text-white transition-colors"
                >
                  Start a conversation
                </button>
              )}
            </div>
          ) : (
            <div className="py-1">
              {filteredConversations.map((conversation) => {
                const id = conversation._id || conversation.id;
                return (
                  <ConversationItem
                    key={id}
                    conversation={conversation}
                    currentUser={currentUser}
                    isSelected={id === selectedId}
                    typingUsers={typingUsers}
                    onlineUsers={onlineUsers}
                    onClick={handleSelectConversation}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* ── Keyboard hint ── */}
        {selectedConversation && (
          <div className="flex-shrink-0 px-4 py-2 border-t border-gray-100 dark:border-gray-800">
            <p className="text-xs text-gray-400 dark:text-gray-600 text-center">
              Press <kbd className="px-1 py-0.5 rounded bg-gray-100 dark:bg-gray-800 font-mono text-gray-500 dark:text-gray-400">Esc</kbd> to deselect
            </p>
          </div>
        )}
      </div>
    </>
  );
}

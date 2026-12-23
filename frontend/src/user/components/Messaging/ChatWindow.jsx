import { useEffect, useRef, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  PhoneIcon,
  VideoCameraIcon,
  MagnifyingGlassIcon,
  EllipsisVerticalIcon,
  ArrowLeftIcon,
  XMarkIcon,
  ChevronDownIcon,
  MapPinIcon,
} from "@heroicons/react/24/outline";
import { CheckIcon } from "@heroicons/react/24/solid";
import { useGetMessagesQuery } from "../../../store/api/messageApi";
import {
  selectAllMessages,
  selectHasMore,
  selectIsLoadingMessages,
  selectReplyingTo,
  selectPinnedMessages,
  setReplyingTo,
  clearConversation,
  prependMessages,
  setMessages,
} from "../../../store/slices/messageSlice";
import {
  selectSelectedConversation,
  selectTypingUsers,
  selectIsUserOnline,
} from "../../../store/slices/chatSlice";
import { selectCurrentUser } from "../../../store/slices/authSlice";
import Avatar from "../ui/Avatar";
import MessageInput from "../Message/MessageInput";

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatDateSeparator(dateStr) {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === now.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatTime(dateStr) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatLastSeen(dateStr) {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function getDateKey(dateStr) {
  if (!dateStr) return "";
  return new Date(dateStr).toDateString();
}

// ─── Message Skeleton ────────────────────────────────────────────────────────

function MessageSkeleton() {
  return (
    <div className="flex flex-col gap-3 px-4 py-2 animate-pulse">
      {[...Array(5)].map((_, i) => (
        <div
          key={i}
          className={`flex items-end gap-2 ${i % 2 === 0 ? "flex-row" : "flex-row-reverse"}`}
        >
          <div className="w-8 h-8 rounded-full bg-gray-700 flex-shrink-0" />
          <div
            className={`h-10 rounded-2xl bg-gray-700 ${i % 2 === 0 ? "w-48" : "w-36"}`}
          />
        </div>
      ))}
    </div>
  );
}

// ─── Typing Bubble ───────────────────────────────────────────────────────────

function TypingBubble({ name }) {
  return (
    <div className="flex items-end gap-2 px-4 pb-1">
      <div className="flex items-center gap-1 bg-gray-800 rounded-2xl rounded-bl-sm px-4 py-2.5 max-w-xs">
        <span className="text-xs text-gray-400 mr-1">{name} is typing</span>
        <span className="flex gap-0.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}

// ─── Date Separator ──────────────────────────────────────────────────────────

function DateSeparator({ label }) {
  return (
    <div className="flex items-center gap-3 px-4 py-2">
      <div className="flex-1 h-px bg-gray-700/60" />
      <span className="text-xs text-gray-500 font-medium px-2 py-0.5 bg-gray-800/80 rounded-full">
        {label}
      </span>
      <div className="flex-1 h-px bg-gray-700/60" />
    </div>
  );
}

// ─── Single Message Bubble ───────────────────────────────────────────────────

function MessageBubble({ msg, isOwn, showAvatar, conversation }) {
  const isDeleted = msg.isDeleted;
  const isPending = msg.isPending;

  return (
    <div className={`flex items-end gap-2 ${isOwn ? "flex-row-reverse" : "flex-row"}`}>
      {/* Avatar placeholder / actual avatar */}
      <div className="w-8 flex-shrink-0">
        {showAvatar && !isOwn && (
          <Avatar
            src={conversation?.otherUser?.profilePicture}
            alt={conversation?.otherUser?.name}
            size="sm"
          />
        )}
      </div>

      <div className={`flex flex-col gap-0.5 max-w-[72%] ${isOwn ? "items-end" : "items-start"}`}>
        {/* Replied-to preview inside bubble */}
        {msg.replyTo && (
          <div
            className={`text-xs px-3 py-1.5 rounded-xl mb-0.5 border-l-2 border-violet-400 bg-gray-700/60 text-gray-300 truncate max-w-full ${
              isOwn ? "self-end" : "self-start"
            }`}
          >
            <span className="font-medium text-violet-300 mr-1">
              {msg.replyTo.sender?.name || "Message"}:
            </span>
            {msg.replyTo.content}
          </div>
        )}

        <div
          className={`relative px-4 py-2 rounded-2xl text-sm leading-relaxed break-words ${
            isOwn
              ? "bg-violet-600 text-white rounded-br-sm"
              : "bg-gray-800 text-gray-100 rounded-bl-sm"
          } ${isDeleted ? "opacity-50 italic" : ""} ${isPending ? "opacity-70" : ""}`}
        >
          {isDeleted ? (
            <span className="text-gray-400">This message was deleted</span>
          ) : (
            msg.content
          )}
        </div>

        {/* Timestamp + read status */}
        <div className={`flex items-center gap-1 ${isOwn ? "flex-row-reverse" : "flex-row"}`}>
          <span className="text-[10px] text-gray-500">
            {formatTime(msg.createdAt || msg.timestamp)}
          </span>
          {isOwn && (
            <span className="text-[10px]">
              {isPending ? (
                <span className="text-gray-500">
                  <CheckIcon className="w-3 h-3 inline" />
                </span>
              ) : msg.readBy && msg.readBy.length > 0 ? (
                <span className="text-violet-400">
                  <CheckIcon className="w-3 h-3 inline" />
                  <CheckIcon className="w-3 h-3 inline -ml-1" />
                </span>
              ) : (
                <span className="text-gray-400">
                  <CheckIcon className="w-3 h-3 inline" />
                </span>
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Pinned Message Bar ──────────────────────────────────────────────────────

function PinnedBar({ pinnedMessages, onClose }) {
  const [expanded, setExpanded] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!pinnedMessages || pinnedMessages.length === 0) return null;

  const current = pinnedMessages[currentIndex];

  return (
    <div className="bg-gray-800/90 border-b border-gray-700/60 px-4 py-2">
      <div className="flex items-center gap-2">
        <MapPinIcon className="w-4 h-4 text-violet-400 flex-shrink-0" />
        <div
          className="flex-1 min-w-0 cursor-pointer"
          onClick={() => setExpanded((v) => !v)}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-violet-300">
              Pinned message {pinnedMessages.length > 1 ? `(${currentIndex + 1}/${pinnedMessages.length})` : ""}
            </span>
            <ChevronDownIcon
              className={`w-3.5 h-3.5 text-gray-400 transition-transform ${expanded ? "rotate-180" : ""}`}
            />
          </div>
          <p className="text-xs text-gray-300 truncate mt-0.5">{current?.content}</p>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-full hover:bg-gray-700 text-gray-400 hover:text-white transition-colors flex-shrink-0"
        >
          <XMarkIcon className="w-3.5 h-3.5" />
        </button>
      </div>
      {expanded && pinnedMessages.length > 1 && (
        <div className="mt-2 flex flex-col gap-1 pl-6 max-h-32 overflow-y-auto">
          {pinnedMessages.map((pm, idx) => (
            <button
              key={pm._id || idx}
              onClick={() => { setCurrentIndex(idx); setExpanded(false); }}
              className={`text-xs text-left px-2 py-1 rounded hover:bg-gray-700 transition-colors ${
                idx === currentIndex ? "text-violet-300" : "text-gray-400"
              }`}
            >
              {pm.content}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── More Dropdown ───────────────────────────────────────────────────────────

function MoreDropdown({ onAction, onClose }) {
  const items = [
    { label: "Pin Conversation", action: "pin" },
    { label: "Archive", action: "archive" },
    { label: "Mute Notifications", action: "mute" },
    { label: "Block User", action: "block" },
    { label: "Clear Messages", action: "clear" },
    { label: "View Profile", action: "profile" },
  ];

  return (
    <div className="absolute right-0 top-10 z-50 bg-gray-800 border border-gray-700 rounded-xl shadow-xl min-w-[180px] py-1 overflow-hidden">
      {items.map((item) => (
        <button
          key={item.action}
          onClick={() => { onAction(item.action); onClose(); }}
          className={`w-full text-left px-4 py-2.5 text-sm transition-colors hover:bg-gray-700 ${
            item.action === "block" || item.action === "clear"
              ? "text-red-400 hover:text-red-300"
              : "text-gray-200 hover:text-white"
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

// ─── Search Overlay ──────────────────────────────────────────────────────────

function SearchOverlay({ onClose }) {
  const [query, setQuery] = useState("");
  return (
    <div className="flex items-center gap-2 bg-gray-800 px-3 py-2">
      <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 flex-shrink-0" />
      <input
        autoFocus
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search in conversation..."
        className="flex-1 bg-transparent text-sm text-gray-200 placeholder-gray-500 outline-none"
      />
      <button
        onClick={onClose}
        className="p-1 rounded-full hover:bg-gray-700 text-gray-400 hover:text-white transition-colors"
      >
        <XMarkIcon className="w-4 h-4" />
      </button>
    </div>
  );
}

// ─── Reply Preview Strip ─────────────────────────────────────────────────────

function ReplyPreview({ replyingTo, onCancel }) {
  if (!replyingTo) return null;
  return (
    <div className="flex items-center gap-3 bg-gray-800/90 border-t border-gray-700/60 px-4 py-2">
      <div className="w-0.5 h-8 bg-violet-400 rounded-full flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-violet-300 mb-0.5">
          {replyingTo.sender?.name || "Message"}
        </p>
        <p className="text-xs text-gray-400 truncate">{replyingTo.content}</p>
      </div>
      <button
        onClick={onCancel}
        className="p-1 rounded-full hover:bg-gray-700 text-gray-400 hover:text-white transition-colors flex-shrink-0"
      >
        <XMarkIcon className="w-4 h-4" />
      </button>
    </div>
  );
}

// ─── Main ChatWindow ─────────────────────────────────────────────────────────

export default function ChatWindow({ onBack }) {
  const dispatch = useDispatch();
  const conversation = useSelector(selectSelectedConversation);
  const conversationId = conversation?._id || conversation?.id;

  const currentUser = useSelector(selectCurrentUser);
  const messages = useSelector(selectAllMessages(conversationId));
  const hasMore = useSelector(selectHasMore(conversationId));
  const isLoadingMessages = useSelector(selectIsLoadingMessages(conversationId));
  const replyingTo = useSelector(selectReplyingTo);
  const pinnedMessages = useSelector(selectPinnedMessages(conversationId));
  const typingUserIds = useSelector(selectTypingUsers(conversationId));

  // Derive the other participant from conversation
  const otherUser = conversation?.otherUser || conversation?.participants?.find(
    (p) => (p._id || p.id) !== (currentUser?._id || currentUser?.id)
  );
  const isOnline = useSelector(selectIsUserOnline(otherUser?._id || otherUser?.id || ""));

  // Pagination state
  const [page, setPage] = useState(1);

  // UI state
  const [showMore, setShowMore] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showPinned, setShowPinned] = useState(true);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  // Refs
  const scrollContainerRef = useRef(null);
  const bottomRef = useRef(null);
  const topSentinelRef = useRef(null);
  const prevScrollHeightRef = useRef(0);
  const isInitialLoadRef = useRef(true);

  // RTK Query — fetch messages
  const { data, isFetching } = useGetMessagesQuery(
    { chatId: conversationId, page, limit: 30 },
    { skip: !conversationId }
  );

  // Sync fetched messages into Redux store
  useEffect(() => {
    if (!data || !conversationId) return;
    const { messages: fetched = [], hasMore: more, nextCursor } = data;
    if (page === 1) {
      dispatch(setMessages({ conversationId, messages: fetched, hasMore: more, nextCursor }));
    } else {
      dispatch(prependMessages({ conversationId, messages: fetched, hasMore: more, nextCursor }));
    }
  }, [data, conversationId, page, dispatch]);

  // Scroll to bottom on initial load or new message from current session
  useEffect(() => {
    if (!scrollContainerRef.current) return;
    if (isInitialLoadRef.current && messages.length > 0) {
      bottomRef.current?.scrollIntoView({ behavior: "auto" });
      isInitialLoadRef.current = false;
      return;
    }
    if (isAtBottom) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, isAtBottom]);

  // Reset on conversation change
  useEffect(() => {
    setPage(1);
    isInitialLoadRef.current = true;
    setIsAtBottom(true);
    setShowScrollBtn(false);
  }, [conversationId]);

  // Preserve scroll position when prepending older messages
  useEffect(() => {
    if (page > 1 && scrollContainerRef.current) {
      const el = scrollContainerRef.current;
      const newScrollHeight = el.scrollHeight;
      const diff = newScrollHeight - prevScrollHeightRef.current;
      el.scrollTop = diff;
    }
  }, [messages, page]);

  // handleScroll: track if user is near bottom
  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const threshold = 80;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
    setIsAtBottom(atBottom);
    setShowScrollBtn(!atBottom);
  }, []);

  // handleLoadMore: triggered by IntersectionObserver at top sentinel
  const handleLoadMore = useCallback(() => {
    if (!hasMore || isFetching || isLoadingMessages) return;
    const el = scrollContainerRef.current;
    if (el) prevScrollHeightRef.current = el.scrollHeight;
    setPage((prev) => prev + 1);
  }, [hasMore, isFetching, isLoadingMessages]);

  // IntersectionObserver for infinite scroll at top
  useEffect(() => {
    const sentinel = topSentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) handleLoadMore();
      },
      { root: scrollContainerRef.current, threshold: 0.1 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [handleLoadMore]);

  // Typing users display name
  const typingName = typingUserIds.length > 0
    ? (otherUser?.name || otherUser?.username || "Someone")
    : null;

  // Group messages with date separators
  const groupedItems = [];
  let lastDateKey = "";
  let lastSenderId = "";

  messages.forEach((msg, idx) => {
    const msgDate = msg.createdAt || msg.timestamp;
    const dateKey = getDateKey(msgDate);
    const senderId = msg.sender?._id || msg.sender?.id || msg.senderId?._id || msg.senderId;
    const isOwn = senderId === (currentUser?._id || currentUser?.id);

    if (dateKey !== lastDateKey) {
      groupedItems.push({ type: "separator", dateKey, label: formatDateSeparator(msgDate) });
      lastDateKey = dateKey;
      lastSenderId = "";
    }

    const showAvatar = senderId !== lastSenderId && !isOwn;
    groupedItems.push({ type: "message", msg, isOwn, showAvatar });
    lastSenderId = senderId;
  });

  // More dropdown actions
  const handleMoreAction = (action) => {
    if (action === "clear") {
      dispatch(clearConversation(conversationId));
    }
  };

  // Cancel reply
  const handleCancelReply = () => dispatch(setReplyingTo(null));

  if (!conversation) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-gray-900 text-gray-500">
        <div className="w-16 h-16 rounded-full bg-gray-800 flex items-center justify-center mb-4">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
        </div>
        <p className="text-sm">Select a conversation to start chatting</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gray-900 overflow-hidden">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 px-3 py-3 bg-gray-900/95 border-b border-gray-800 flex-shrink-0 z-10">
        {/* Back button (mobile) */}
        <button
          onClick={onBack}
          className="md:hidden p-1.5 rounded-full hover:bg-gray-800 text-gray-400 hover:text-white transition-colors flex-shrink-0"
        >
          <ArrowLeftIcon className="w-5 h-5" />
        </button>

        {/* Avatar + info */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="relative flex-shrink-0">
            <Avatar
              src={otherUser?.profilePicture || otherUser?.avatar}
              alt={otherUser?.name || otherUser?.username}
              size="md"
            />
            {isOnline && (
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full ring-2 ring-gray-900" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">
              {otherUser?.name || otherUser?.username || conversation?.name || "Chat"}
            </p>
            <p className="text-xs text-gray-400 truncate">
              {isOnline
                ? "Online"
                : otherUser?.lastSeen
                ? `Last seen ${formatLastSeen(otherUser.lastSeen)}`
                : "Offline"}
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-0.5 flex-shrink-0">
          <button
            title="Voice call"
            className="p-2 rounded-full hover:bg-gray-800 text-gray-400 hover:text-white transition-colors"
          >
            <PhoneIcon className="w-5 h-5" />
          </button>
          <button
            title="Video call"
            className="p-2 rounded-full hover:bg-gray-800 text-gray-400 hover:text-white transition-colors"
          >
            <VideoCameraIcon className="w-5 h-5" />
          </button>
          <button
            title="Search messages"
            onClick={() => setShowSearch((v) => !v)}
            className={`p-2 rounded-full hover:bg-gray-800 transition-colors ${
              showSearch ? "text-violet-400 bg-gray-800" : "text-gray-400 hover:text-white"
            }`}
          >
            <MagnifyingGlassIcon className="w-5 h-5" />
          </button>
          <div className="relative">
            <button
              title="More options"
              onClick={() => setShowMore((v) => !v)}
              className={`p-2 rounded-full hover:bg-gray-800 transition-colors ${
                showMore ? "text-violet-400 bg-gray-800" : "text-gray-400 hover:text-white"
              }`}
            >
              <EllipsisVerticalIcon className="w-5 h-5" />
            </button>
            {showMore && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowMore(false)}
                />
                <MoreDropdown
                  onAction={handleMoreAction}
                  onClose={() => setShowMore(false)}
                />
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Search bar ─────────────────────────────────────────────────────── */}
      {showSearch && (
        <SearchOverlay onClose={() => setShowSearch(false)} />
      )}

      {/* ── Pinned bar ─────────────────────────────────────────────────────── */}
      {showPinned && pinnedMessages.length > 0 && (
        <PinnedBar
          pinnedMessages={pinnedMessages}
          onClose={() => setShowPinned(false)}
        />
      )}

      {/* ── Messages area ──────────────────────────────────────────────────── */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto overscroll-contain"
        style={{ scrollbarWidth: "thin", scrollbarColor: "#374151 transparent" }}
      >
        {/* Top sentinel for infinite scroll */}
        <div ref={topSentinelRef} className="h-1" />

        {/* Loading older messages spinner */}
        {(isFetching && page > 1) && (
          <div className="flex justify-center py-3">
            <div className="w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Initial loading skeleton */}
        {isLoadingMessages && page === 1 && messages.length === 0 && (
          <MessageSkeleton />
        )}

        {/* Empty state */}
        {!isLoadingMessages && messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500">
            <p className="text-sm">No messages yet. Say hello!</p>
          </div>
        )}

        {/* Grouped message list */}
        <div className="flex flex-col gap-0.5 px-2 py-3">
          {groupedItems.map((item, idx) => {
            if (item.type === "separator") {
              return <DateSeparator key={`sep-${item.dateKey}-${idx}`} label={item.label} />;
            }
            return (
              <MessageBubble
                key={item.msg._id || item.msg.tempId || idx}
                msg={item.msg}
                isOwn={item.isOwn}
                showAvatar={item.showAvatar}
                conversation={conversation}
              />
            );
          })}
        </div>

        {/* Typing indicator */}
        {typingName && <TypingBubble name={typingName} />}

        {/* Bottom anchor */}
        <div ref={bottomRef} className="h-1" />
      </div>

      {/* ── Scroll to bottom button ─────────────────────────────────────────── */}
      {showScrollBtn && (
        <div className="absolute bottom-24 right-4 z-20">
          <button
            onClick={() => bottomRef.current?.scrollIntoView({ behavior: "smooth" })}
            className="w-10 h-10 rounded-full bg-violet-600 hover:bg-violet-500 text-white flex items-center justify-center shadow-lg transition-colors"
          >
            <ChevronDownIcon className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* ── Reply preview strip ─────────────────────────────────────────────── */}
      <ReplyPreview replyingTo={replyingTo} onCancel={handleCancelReply} />

      {/* ── Input ──────────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 border-t border-gray-800">
        <MessageInput
          conversationId={conversationId}
          replyingTo={replyingTo}
          onCancelReply={handleCancelReply}
        />
      </div>
    </div>
  );
}

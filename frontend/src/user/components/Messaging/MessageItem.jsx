import { useState, useRef, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import Avatar from "../ui/Avatar";

// ─── helpers ───────────────────────────────────────────────────────────────

function formatTime(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatFileSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function linkify(text) {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);
  return parts.map((part, i) =>
    urlRegex.test(part) ? (
      <a
        key={i}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="underline text-blue-300 hover:text-blue-100 break-all"
      >
        {part}
      </a>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

function fileIcon(filename) {
  const ext = (filename || "").split(".").pop().toLowerCase();
  if (ext === "pdf") return "📄";
  if (["doc", "docx"].includes(ext)) return "📝";
  if (["zip", "rar", "7z"].includes(ext)) return "🗜️";
  if (["xls", "xlsx"].includes(ext)) return "📊";
  if (["ppt", "pptx"].includes(ext)) return "📑";
  return "📎";
}

const STATUS_ICONS = {
  pending: (
    <span className="text-gray-400 text-xs" title="Pending">⏳</span>
  ),
  sent: (
    <span className="text-gray-400 text-xs" title="Sent">✓</span>
  ),
  delivered: (
    <span className="text-gray-400 text-xs" title="Delivered">✓✓</span>
  ),
  read: (
    <span className="text-blue-400 text-xs" title="Read">✓✓</span>
  ),
};

const QUICK_EMOJIS = ["❤️", "😂", "😮", "😢", "😡", "👍"];

// ─── sub-components ────────────────────────────────────────────────────────

function AudioPlayer({ src }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const toggle = () => {
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setPlaying(!playing);
  };

  const onTimeUpdate = () => {
    const a = audioRef.current;
    if (!a) return;
    setProgress(a.currentTime);
  };

  const onLoadedMetadata = () => {
    setDuration(audioRef.current?.duration || 0);
  };

  const onEnded = () => setPlaying(false);

  const seek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    const time = ratio * duration;
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setProgress(time);
    }
  };

  const pct = duration > 0 ? (progress / duration) * 100 : 0;

  return (
    <div className="flex items-center gap-2 min-w-[160px]">
      <audio
        ref={audioRef}
        src={src}
        onTimeUpdate={onTimeUpdate}
        onLoadedMetadata={onLoadedMetadata}
        onEnded={onEnded}
        className="hidden"
      />
      <button
        onClick={toggle}
        className="w-8 h-8 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 flex-shrink-0"
      >
        {playing ? (
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
            <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
          </svg>
        ) : (
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </button>
      <div
        className="flex-1 h-1.5 bg-white/30 rounded-full cursor-pointer relative"
        onClick={seek}
      >
        <div
          className="h-1.5 bg-white rounded-full"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs opacity-70 flex-shrink-0">
        {Math.floor((duration - progress) / 60)
          .toString()
          .padStart(2, "0")}
        :
        {Math.floor((duration - progress) % 60)
          .toString()
          .padStart(2, "0")}
      </span>
    </div>
  );
}

function ImageExpand({ src, alt }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <img
        src={src}
        alt={alt || "image"}
        className="max-w-[200px] max-h-[200px] rounded-lg cursor-pointer object-cover"
        onClick={() => setOpen(true)}
      />
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80"
          onClick={() => setOpen(false)}
        >
          <img
            src={src}
            alt={alt || "image"}
            className="max-w-[90vw] max-h-[90vh] rounded-xl object-contain"
          />
        </div>
      )}
    </>
  );
}

function ReplyPreview({ replyTo, isOwn }) {
  if (!replyTo) return null;
  const barColor = isOwn ? "border-white/60" : "border-indigo-500";
  return (
    <div
      className={`border-l-4 ${barColor} pl-2 mb-1 rounded-sm bg-white/10 py-0.5`}
    >
      {replyTo.senderName && (
        <p className="text-xs font-semibold opacity-90 truncate">
          {replyTo.senderName}
        </p>
      )}
      <p className="text-xs opacity-70 truncate max-w-[220px]">
        {replyTo.contentType === "image"
          ? "📷 Photo"
          : replyTo.contentType === "video"
          ? "🎥 Video"
          : replyTo.contentType === "audio" || replyTo.contentType === "voiceNote"
          ? "🎵 Audio"
          : replyTo.contentType === "file"
          ? "📎 File"
          : replyTo.text || replyTo.content || ""}
      </p>
    </div>
  );
}

function ReactionsRow({ reactions, onReact }) {
  if (!reactions || reactions.length === 0) return null;

  const grouped = reactions.reduce((acc, r) => {
    acc[r.emoji] = acc[r.emoji] || { emoji: r.emoji, count: 0, users: [] };
    acc[r.emoji].count += 1;
    acc[r.emoji].users.push(r.userId);
    return acc;
  }, {});

  return (
    <div className="flex flex-wrap gap-1 mt-1">
      {Object.values(grouped).map(({ emoji, count }) => (
        <button
          key={emoji}
          onClick={() => onReact && onReact(emoji)}
          className="flex items-center gap-0.5 bg-white/10 hover:bg-white/20 rounded-full px-1.5 py-0.5 text-xs border border-white/20 transition"
        >
          <span>{emoji}</span>
          {count > 1 && <span className="text-gray-200">{count}</span>}
        </button>
      ))}
    </div>
  );
}

function ContextMenu({
  x,
  y,
  isOwn,
  contentType,
  isDeleted,
  onReply,
  onEdit,
  onDelete,
  onReact,
  onForward,
  onStar,
  onPin,
  onCopy,
  onClose,
}) {
  const ref = useRef(null);
  const [showDeleteSub, setShowDeleteSub] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("touchstart", handler);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("touchstart", handler);
    };
  }, [onClose]);

  const item =
    "flex items-center gap-2 w-full text-left px-4 py-2 text-sm hover:bg-white/10 rounded transition text-gray-100 cursor-pointer";

  const doAction = (fn, ...args) => {
    fn && fn(...args);
    onClose();
  };

  return (
    <div
      ref={ref}
      className="fixed z-50 bg-gray-800 border border-gray-700 rounded-xl shadow-2xl py-1 min-w-[180px]"
      style={{ top: y, left: x }}
    >
      {showEmojiPicker ? (
        <div className="px-3 py-2">
          <p className="text-xs text-gray-400 mb-2">React</p>
          <div className="flex gap-2">
            {QUICK_EMOJIS.map((e) => (
              <button
                key={e}
                className="text-lg hover:scale-125 transition-transform"
                onClick={() => doAction(onReact, e)}
              >
                {e}
              </button>
            ))}
          </div>
        </div>
      ) : showDeleteSub ? (
        <>
          <button className={item} onClick={() => doAction(onDelete, "me")}>
            🗑️ Delete for me
          </button>
          {isOwn && (
            <button
              className={item}
              onClick={() => doAction(onDelete, "everyone")}
            >
              🗑️ Delete for everyone
            </button>
          )}
          <button
            className={`${item} text-gray-400`}
            onClick={() => setShowDeleteSub(false)}
          >
            ← Back
          </button>
        </>
      ) : (
        <>
          {!isDeleted && (
            <button className={item} onClick={() => doAction(onReply)}>
              ↩️ Reply
            </button>
          )}
          {!isDeleted && (
            <button
              className={item}
              onClick={() => setShowEmojiPicker(true)}
            >
              😊 React
            </button>
          )}
          {isOwn && !isDeleted && contentType === "text" && (
            <button className={item} onClick={() => doAction(onEdit)}>
              ✏️ Edit
            </button>
          )}
          {!isDeleted && (
            <button className={item} onClick={() => doAction(onForward)}>
              ↗️ Forward
            </button>
          )}
          {!isDeleted && contentType === "text" && (
            <button className={item} onClick={() => doAction(onCopy)}>
              📋 Copy text
            </button>
          )}
          {!isDeleted && (
            <button className={item} onClick={() => doAction(onStar)}>
              ⭐ Star
            </button>
          )}
          {!isDeleted && (
            <button className={item} onClick={() => doAction(onPin)}>
              📌 Pin
            </button>
          )}
          <button
            className={`${item} text-red-400`}
            onClick={() => setShowDeleteSub(true)}
          >
            🗑️ Delete
          </button>
        </>
      )}
    </div>
  );
}

// ─── main component ────────────────────────────────────────────────────────

export default function MessageItem({
  message,
  isOwn,
  showAvatar,
  previousMessage,
  onReply,
  onEdit,
  onDelete,
  onReact,
  onForward,
  onStar,
  onPin,
}) {
  const [contextMenu, setContextMenu] = useState(null);
  const longPressTimer = useRef(null);
  const bubbleRef = useRef(null);

  if (!message) return null;

  const {
    contentType = "text",
    content,
    text,
    imageUrl,
    videoUrl,
    audioUrl,
    fileUrl,
    fileName,
    fileSize,
    replyTo,
    forwardedFrom,
    isEdited,
    deletedAt,
    isDeleted,
    reactions = [],
    status = "sent",
    createdAt,
    sender,
    senderAvatar,
  } = message;

  const msgText = text || content || "";
  const isDeletedMsg = !!(isDeleted || deletedAt);

  // ── context menu ───────────────────────────────────────────────────────

  const openMenu = useCallback((e) => {
    e.preventDefault();
    const viewportWidth = window.innerWidth;
    const menuWidth = 190;
    let x = e.clientX ?? (e.touches?.[0]?.clientX ?? 0);
    let y = e.clientY ?? (e.touches?.[0]?.clientY ?? 0);
    if (x + menuWidth > viewportWidth) x = viewportWidth - menuWidth - 8;
    setContextMenu({ x, y });
  }, []);

  const closeMenu = useCallback(() => setContextMenu(null), []);

  const handleContextMenu = (e) => {
    e.preventDefault();
    openMenu(e);
  };

  const handleTouchStart = (e) => {
    longPressTimer.current = setTimeout(() => openMenu(e), 500);
  };

  const handleTouchEnd = () => {
    clearTimeout(longPressTimer.current);
  };

  const handleCopy = () => {
    if (msgText) navigator.clipboard.writeText(msgText).catch(() => {});
  };

  // ── content renderer ───────────────────────────────────────────────────

  const renderContent = () => {
    if (isDeletedMsg) {
      return (
        <p className="italic text-gray-400 text-sm select-none">
          This message was deleted
        </p>
      );
    }

    switch (contentType) {
      case "image":
        return <ImageExpand src={imageUrl || content} alt="sent image" />;

      case "video":
        return (
          <video
            src={videoUrl || content}
            controls
            className="max-w-[260px] max-h-[200px] rounded-lg object-cover"
          />
        );

      case "audio":
      case "voiceNote":
        return <AudioPlayer src={audioUrl || content} />;

      case "file":
        return (
          <div className="flex items-center gap-3 bg-white/10 rounded-lg px-3 py-2 min-w-[180px]">
            <span className="text-2xl">{fileIcon(fileName)}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {fileName || "File"}
              </p>
              {fileSize && (
                <p className="text-xs opacity-60">
                  {formatFileSize(fileSize)}
                </p>
              )}
            </div>
            {(fileUrl || content) && (
              <a
                href={fileUrl || content}
                download={fileName}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-shrink-0 p-1.5 rounded-full bg-white/20 hover:bg-white/30 transition"
              >
                <svg
                  className="w-4 h-4 fill-current"
                  viewBox="0 0 24 24"
                >
                  <path d="M19 9h-4V3H9v6H5l7 7 7-7zm-8 2V5h2v6h1.17L12 13.17 9.83 11H11zm-6 7h14v2H5v-2z" />
                </svg>
              </a>
            )}
          </div>
        );

      case "text":
      default:
        return (
          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
            {linkify(msgText)}
          </p>
        );
    }
  };

  // ── layout ─────────────────────────────────────────────────────────────

  const bubbleBg = isOwn
    ? "bg-indigo-600 text-white"
    : "bg-gray-700 text-gray-100";

  const avatarPlaceholder = (
    <div className="w-8 h-8 flex-shrink-0" />
  );

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
        className={`flex items-end gap-2 px-2 py-0.5 ${
          isOwn ? "flex-row-reverse" : "flex-row"
        }`}
      >
        {/* Avatar */}
        {!isOwn && (
          <div className="flex-shrink-0 self-end mb-1">
            {showAvatar ? (
              <Avatar
                src={senderAvatar || sender?.avatar || sender?.profilePic}
                alt={sender?.name || "User"}
                size="sm"
              />
            ) : (
              avatarPlaceholder
            )}
          </div>
        )}

        {/* Bubble */}
        <div
          className={`flex flex-col ${
            isOwn ? "items-end" : "items-start"
          } max-w-[70%]`}
        >
          {/* Sender name (group chats, other's messages) */}
          {!isOwn && showAvatar && sender?.name && (
            <span className="text-xs text-indigo-400 font-semibold mb-0.5 ml-1">
              {sender.name}
            </span>
          )}

          {/* Forwarded label */}
          {forwardedFrom && !isDeletedMsg && (
            <div className="flex items-center gap-1 text-xs opacity-60 mb-0.5">
              <svg
                className="w-3 h-3"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M14 5l7 7m0 0l-7 7m7-7H3"
                />
              </svg>
              <span>Forwarded message</span>
            </div>
          )}

          <div
            ref={bubbleRef}
            className={`relative rounded-2xl px-3 py-2 shadow-md cursor-default select-text ${bubbleBg} ${
              isOwn ? "rounded-br-sm" : "rounded-bl-sm"
            }`}
            onContextMenu={handleContextMenu}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onTouchMove={handleTouchEnd}
          >
            {/* Reply preview */}
            {replyTo && !isDeletedMsg && (
              <ReplyPreview replyTo={replyTo} isOwn={isOwn} />
            )}

            {/* Main content */}
            {renderContent()}

            {/* Edited + status row */}
            {!isDeletedMsg && (
              <div
                className={`flex items-center gap-1 mt-0.5 ${
                  isOwn ? "justify-end" : "justify-start"
                }`}
              >
                {isEdited && (
                  <span className="text-[10px] opacity-50">(edited)</span>
                )}
                <span className="text-[10px] opacity-50">
                  {formatTime(createdAt)}
                </span>
                {isOwn && (
                  <span className="ml-0.5">
                    {STATUS_ICONS[status] || STATUS_ICONS.sent}
                  </span>
                )}
              </div>
            )}

            {isDeletedMsg && (
              <span className="text-[10px] opacity-40 block text-right mt-0.5">
                {formatTime(createdAt)}
              </span>
            )}
          </div>

          {/* Reactions */}
          {!isDeletedMsg && reactions.length > 0 && (
            <ReactionsRow reactions={reactions} onReact={onReact} />
          )}
        </div>
      </motion.div>

      {/* Context menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          isOwn={isOwn}
          contentType={contentType}
          isDeleted={isDeletedMsg}
          onReply={onReply}
          onEdit={onEdit}
          onDelete={onDelete}
          onReact={onReact}
          onForward={onForward}
          onStar={onStar}
          onPin={onPin}
          onCopy={handleCopy}
          onClose={closeMenu}
        />
      )}
    </>
  );
}

// =============================================================================
// FILE 1: src/utils/messageUtils.js
// Utility functions for messaging features
// =============================================================================

import { formatDistanceToNow, isToday as dateFnsIsToday, isYesterday as dateFnsIsYesterday, format } from 'date-fns';

/**
 * Format a date into "2:30 PM" style time string.
 * @param {Date|string|number} date
 * @returns {string}
 */
export function formatMessageTime(date) {
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
}

/**
 * Format a date into "Today", "Yesterday", or "Mon, Jun 16".
 * @param {Date|string|number} date
 * @returns {string}
 */
export function formatMessageDate(date) {
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  if (dateFnsIsToday(d)) return 'Today';
  if (dateFnsIsYesterday(d)) return 'Yesterday';
  return format(d, 'EEE, MMM d');
}

/**
 * Format a date as a relative time string like "2m ago", "5h ago", "3d ago".
 * Uses date-fns under the hood.
 * @param {Date|string|number} date
 * @returns {string}
 */
export function formatRelativeTime(date) {
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  const now = Date.now();
  const diffMs = now - d.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;

  // Fall back to date-fns for longer periods
  return formatDistanceToNow(d, { addSuffix: true });
}

/**
 * Group an array of messages by calendar date.
 * @param {Array<Object>} messages - each message must have a createdAt or timestamp field
 * @returns {Array<{date: string, messages: Array<Object>}>}
 */
export function groupMessagesByDate(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return [];

  const groups = [];
  const map = new Map();

  messages.forEach((msg) => {
    const d = new Date(msg.createdAt || msg.timestamp || 0);
    const key = isNaN(d.getTime()) ? 'Unknown' : format(d, 'yyyy-MM-dd');
    if (!map.has(key)) {
      const label = formatMessageDate(d);
      const group = { date: label, messages: [] };
      map.set(key, group);
      groups.push(group);
    }
    map.get(key).messages.push(msg);
  });

  return groups;
}

/**
 * Annotate messages with grouping flags.
 * Adds isFirstInGroup, isLastInGroup, showAvatar to each message object (cloned).
 * Consecutive messages are defined as same sender within 5 minutes of each other.
 * @param {Array<Object>} messages
 * @returns {Array<Object>}
 */
export function groupConsecutiveMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return [];

  const FIVE_MINUTES = 5 * 60 * 1000;

  return messages.map((msg, i) => {
    const prev = messages[i - 1];
    const next = messages[i + 1];

    const getSenderId = (m) => m?.senderId || m?.sender?._id || m?.sender?.id || m?.sender;
    const getTime = (m) => new Date(m?.createdAt || m?.timestamp || 0).getTime();

    const sameSenderAsPrev =
      prev && getSenderId(prev) === getSenderId(msg) && getTime(msg) - getTime(prev) < FIVE_MINUTES;
    const sameSenderAsNext =
      next && getSenderId(next) === getSenderId(msg) && getTime(next) - getTime(msg) < FIVE_MINUTES;

    const isFirstInGroup = !sameSenderAsPrev;
    const isLastInGroup = !sameSenderAsNext;
    const showAvatar = isLastInGroup;

    return { ...msg, isFirstInGroup, isLastInGroup, showAvatar };
  });
}

/**
 * Determine the delivery/read status icon key for a message.
 * @param {Object} message
 * @param {string} currentUserId
 * @returns {'pending'|'sent'|'delivered'|'read'}
 */
export function getMessageStatusIcon(message, currentUserId) {
  if (!message) return 'pending';

  const senderId = message.senderId || message.sender?._id || message.sender?.id || message.sender;
  if (String(senderId) !== String(currentUserId)) return null;

  if (message.isPending || message.status === 'pending') return 'pending';

  const readBy = message.readBy || [];
  const deliveredTo = message.deliveredTo || [];

  const othersRead = readBy.some((r) => {
    const uid = r.userId || r.user;
    return String(uid) !== String(currentUserId);
  });
  if (othersRead) return 'read';

  const othersDelivered = deliveredTo.some((d) => {
    const uid = d.userId || d.user;
    return String(uid) !== String(currentUserId);
  });
  if (othersDelivered) return 'delivered';

  if (message.status === 'sent' || message._id) return 'sent';

  return 'pending';
}

/**
 * Truncate text to maxLength, appending ellipsis if needed.
 * @param {string} text
 * @param {number} maxLength
 * @returns {string}
 */
export function truncateText(text, maxLength) {
  if (!text || typeof text !== 'string') return '';
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
}

/**
 * Parse text and detect URLs, returning an array of segments.
 * @param {string} text
 * @returns {Array<{type: 'text'|'link', content: string}>}
 */
export function detectLinks(text) {
  if (!text || typeof text !== 'string') return [{ type: 'text', content: '' }];

  const URL_REGEX = /https?:\/\/[^\s<>"{}|\\^`[\]]+/gi;
  const result = [];
  let lastIndex = 0;
  let match;

  while ((match = URL_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      result.push({ type: 'text', content: text.slice(lastIndex, match.index) });
    }
    result.push({ type: 'link', content: match[0] });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    result.push({ type: 'text', content: text.slice(lastIndex) });
  }

  return result.length > 0 ? result : [{ type: 'text', content: text }];
}

/**
 * Return an emoji string representing a file type.
 * @param {string} fileType - mime type or extension
 * @returns {string}
 */
export function getFileIcon(fileType) {
  if (!fileType) return '📄';
  const type = fileType.toLowerCase();

  if (type.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)$/i.test(type)) return '🖼️';
  if (type.startsWith('video/') || /\.(mp4|mov|avi|mkv|webm|flv|wmv)$/i.test(type)) return '🎬';
  if (type.startsWith('audio/') || /\.(mp3|wav|ogg|flac|aac|m4a)$/i.test(type)) return '🎵';
  if (type.includes('pdf') || /\.pdf$/i.test(type)) return '📕';
  if (type.includes('word') || /\.(doc|docx)$/i.test(type)) return '📝';
  if (type.includes('excel') || type.includes('spreadsheet') || /\.(xls|xlsx|csv)$/i.test(type)) return '📊';
  if (type.includes('powerpoint') || type.includes('presentation') || /\.(ppt|pptx)$/i.test(type)) return '📋';
  if (type.includes('zip') || type.includes('rar') || type.includes('tar') || /\.(zip|rar|tar|gz|7z)$/i.test(type)) return '🗜️';
  if (type.includes('text') || /\.(txt|md|log)$/i.test(type)) return '📃';
  if (type.includes('javascript') || type.includes('typescript') || /\.(js|ts|jsx|tsx|py|java|cpp|c|cs|php|rb|go|rs)$/i.test(type)) return '💻';

  return '📄';
}

/**
 * Format a byte count into a human-readable string like "1.2 MB" or "345 KB".
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  if (bytes === null || bytes === undefined || isNaN(bytes)) return '0 B';
  if (bytes === 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / Math.pow(1024, i);

  return `${value % 1 === 0 ? value : value.toFixed(1)} ${units[i]}`;
}

/**
 * Derive a content type string from a MIME type.
 * @param {string} mimeType
 * @returns {string} one of 'image'|'video'|'audio'|'file'
 */
export function getContentTypeFromMime(mimeType) {
  if (!mimeType) return 'file';
  if (isImageType(mimeType)) return 'image';
  if (isVideoType(mimeType)) return 'video';
  if (isAudioType(mimeType)) return 'audio';
  return 'file';
}

/**
 * Check if a MIME type represents an image.
 * @param {string} mimeType
 * @returns {boolean}
 */
export function isImageType(mimeType) {
  if (!mimeType) return false;
  return mimeType.startsWith('image/');
}

/**
 * Check if a MIME type represents a video.
 * @param {string} mimeType
 * @returns {boolean}
 */
export function isVideoType(mimeType) {
  if (!mimeType) return false;
  return mimeType.startsWith('video/');
}

/**
 * Check if a MIME type represents an audio file.
 * @param {string} mimeType
 * @returns {boolean}
 */
export function isAudioType(mimeType) {
  if (!mimeType) return false;
  return mimeType.startsWith('audio/');
}

/**
 * Generate a temporary message ID for optimistic UI updates.
 * @returns {string} e.g. "temp_1718700000000_0.4829"
 */
export function generateTempId() {
  return `temp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

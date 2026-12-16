// =============================================================================
// FILE 3: src/constants/messagingConstants.js
// Shared constants for the messaging / chat feature
// =============================================================================

// ---------------------------------------------------------------------------
// Emoji reactions available in the reaction picker
// ---------------------------------------------------------------------------
export const REACTION_EMOJIS = ['❤️', '😂', '😮', '😢', '😡', '👍', '🎉', '🙏'];

// ---------------------------------------------------------------------------
// Pagination — number of messages fetched per page / scroll event
// ---------------------------------------------------------------------------
export const MESSAGE_LIMIT = 30;

// ---------------------------------------------------------------------------
// Typing indicator — stop broadcasting "typing" after this many ms of silence
// ---------------------------------------------------------------------------
export const TYPING_DEBOUNCE_MS = 3000;

// ---------------------------------------------------------------------------
// Maximum allowed upload sizes (in bytes)
// ---------------------------------------------------------------------------
export const MAX_FILE_SIZE = {
  image: 10_485_760,   // 10 MB
  video: 104_857_600,  // 100 MB
  audio: 26_214_400,   // 25 MB
  other: 52_428_800,   // 50 MB
};

// ---------------------------------------------------------------------------
// Whitelisted MIME types per category
// ---------------------------------------------------------------------------
export const ALLOWED_FILE_TYPES = {
  image: [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/svg+xml',
    'image/bmp',
    'image/tiff',
  ],
  video: [
    'video/mp4',
    'video/mpeg',
    'video/quicktime',
    'video/x-msvideo',
    'video/x-matroska',
    'video/webm',
    'video/x-flv',
    'video/x-ms-wmv',
    'video/3gpp',
  ],
  audio: [
    'audio/mpeg',
    'audio/wav',
    'audio/ogg',
    'audio/flac',
    'audio/aac',
    'audio/x-m4a',
    'audio/mp4',
    'audio/webm',
  ],
  file: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/zip',
    'application/x-zip-compressed',
    'application/x-rar-compressed',
    'application/x-tar',
    'application/gzip',
    'application/x-7z-compressed',
    'text/plain',
    'text/csv',
    'text/markdown',
  ],
};

// ---------------------------------------------------------------------------
// Content type enum — mirrors what the backend stores on a Message document
// ---------------------------------------------------------------------------
export const CONTENT_TYPES = Object.freeze({
  TEXT: 'text',
  IMAGE: 'image',
  VIDEO: 'video',
  AUDIO: 'audio',
  FILE: 'file',
  VOICE_NOTE: 'voiceNote',
  STICKER: 'sticker',
  GIF: 'gif',
  LOCATION: 'location',
  POST: 'post',
  PROFILE: 'profile',
  STORY: 'story',
  SYSTEM: 'system',
});

// ---------------------------------------------------------------------------
// Privacy options for who can send messages / see a conversation
// ---------------------------------------------------------------------------
export const PRIVACY_OPTIONS = ['everyone', 'followers', 'connections', 'mutual'];

// ---------------------------------------------------------------------------
// Conversation list tab filters
// ---------------------------------------------------------------------------
export const TAB_OPTIONS = ['all', 'unread', 'archived', 'pinned'];

// ---------------------------------------------------------------------------
// Legacy file icon map — kept for backwards compatibility
// ---------------------------------------------------------------------------
export const FILE_ICONS = {
  pdf: '📄',
  docx: '📝',
  zip: '🗜️',
  audio: '🎵',
  video: '🎬',
  image: '🖼️',
  other: '📎',
};

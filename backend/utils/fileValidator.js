const path = require('path')

const MB = 1024 * 1024

// extension -> allowed MIME types
const ALLOWED = {
  image: {
    '.jpg': ['image/jpeg'],
    '.jpeg': ['image/jpeg'],
    '.png': ['image/png'],
    '.webp': ['image/webp'],
    '.gif': ['image/gif']
  },
  video: {
    '.mp4': ['video/mp4'],
    '.webm': ['video/webm'],
    '.mov': ['video/quicktime']
  },
  document: {
    '.pdf': ['application/pdf'],
    '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    '.txt': ['text/plain']
  },
  // browsers report many MIME types for source files, so these accept any text-like type
  code: {
    '.js': ['text/javascript', 'application/javascript', 'text/plain'],
    '.ts': ['text/plain', 'video/mp2t', 'application/typescript', 'text/typescript'],
    '.jsx': ['text/jsx', 'text/javascript', 'text/plain'],
    '.tsx': ['text/tsx', 'text/plain'],
    '.py': ['text/x-python', 'text/plain', 'application/x-python-code'],
    '.java': ['text/x-java-source', 'text/x-java', 'text/plain'],
    '.cpp': ['text/x-c++src', 'text/x-c', 'text/plain'],
    '.c': ['text/x-csrc', 'text/x-c', 'text/plain'],
    '.json': ['application/json', 'text/plain'],
    '.html': ['text/html', 'text/plain'],
    '.css': ['text/css', 'text/plain'],
    '.md': ['text/markdown', 'text/x-markdown', 'text/plain']
  }
}

// Some browsers send an empty or generic type for source files
const GENERIC_MIME = ['', 'application/octet-stream']

const BLOCKED_EXTENSIONS = ['.exe', '.bat', '.cmd', '.sh', '.dll', '.msi', '.com', '.scr', '.ps1', '.vbs', '.jar', '.apk']

const SIZE_LIMITS = {
  image: 5 * MB,
  gif: 10 * MB,
  document: 10 * MB,
  video: 50 * MB,
  code: 1 * MB
}

const LANGUAGE_BY_EXTENSION = {
  '.js': 'javascript', '.jsx': 'javascript', '.ts': 'typescript', '.tsx': 'typescript',
  '.py': 'python', '.java': 'java', '.cpp': 'cpp', '.c': 'c', '.json': 'json',
  '.html': 'html', '.css': 'css', '.md': 'markdown'
}

const getExtension = (name = '') => path.extname(String(name)).toLowerCase()

// 'image' | 'video' | 'document' | 'code' | null
const getCategory = (name) => {
  const ext = getExtension(name)
  return Object.keys(ALLOWED).find((category) => ALLOWED[category][ext]) || null
}

// Limit key: gif has its own size limit
const getSizeKey = (name, category) => (getExtension(name) === '.gif' ? 'gif' : category)

const formatSize = (bytes) => `${Math.round((bytes / MB) * 10) / 10}MB`

// Returns { ok: true, category, ext } or { ok: false, message }
const validateFile = ({ originalname, mimetype, size }) => {
  const ext = getExtension(originalname)

  if (BLOCKED_EXTENSIONS.includes(ext)) {
    return { ok: false, message: `${originalname}: executable files are not allowed` }
  }

  const category = getCategory(originalname)
  if (!category) {
    return { ok: false, message: `${originalname}: this file type is not supported` }
  }

  const mime = String(mimetype || '').toLowerCase()
  const mimeMatches = ALLOWED[category][ext].includes(mime)
  // Only code files may arrive with a blank/generic type
  const genericOk = category === 'code' && GENERIC_MIME.includes(mime)
  if (!mimeMatches && !genericOk) {
    return { ok: false, message: `${originalname}: file content type does not match its extension` }
  }

  if (typeof size === 'number') {
    const limit = SIZE_LIMITS[getSizeKey(originalname, category)]
    if (size > limit) {
      return { ok: false, message: `${originalname} is too large. Maximum for this type is ${formatSize(limit)}` }
    }
  }

  return { ok: true, category, ext }
}

// A pasted snippet: { language, content }
const validateSnippet = (snippet) => {
  if (!snippet || typeof snippet.content !== 'string' || !snippet.content.trim()) {
    return { ok: false, message: 'Code snippet cannot be empty' }
  }
  if (Buffer.byteLength(snippet.content, 'utf8') > SIZE_LIMITS.code) {
    return { ok: false, message: `Code snippet is too large. Maximum is ${formatSize(SIZE_LIMITS.code)}` }
  }
  return { ok: true }
}

const allowedExtensions = () => Object.values(ALLOWED).flatMap((group) => Object.keys(group))

module.exports = {
  ALLOWED,
  SIZE_LIMITS,
  BLOCKED_EXTENSIONS,
  LANGUAGE_BY_EXTENSION,
  getExtension,
  getCategory,
  validateFile,
  validateSnippet,
  allowedExtensions
}

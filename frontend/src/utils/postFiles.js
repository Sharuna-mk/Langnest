const MB = 1024 * 1024

// extension -> category. Mirrors the backend whitelist (Langnest-backend/utils/fileValidator.js)
const EXTENSIONS = {
  image: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
  video: ['.mp4', '.webm', '.mov'],
  document: ['.pdf', '.docx', '.txt'],
  code: ['.js', '.ts', '.jsx', '.tsx', '.py', '.java', '.cpp', '.c', '.json', '.html', '.css', '.md']
}

const BLOCKED = ['.exe', '.bat', '.cmd', '.sh', '.dll', '.msi', '.com', '.scr', '.ps1', '.vbs', '.jar', '.apk']

const SIZE_LIMITS = { image: 5 * MB, gif: 10 * MB, document: 10 * MB, video: 50 * MB, code: 1 * MB }

export const ACCEPT = Object.values(EXTENSIONS).flat().join(',')

export const SNIPPET_LANGUAGES = [
  'javascript', 'typescript', 'python', 'java', 'cpp', 'c', 'json', 'html', 'css', 'markdown'
]

const LANGUAGE_BY_EXTENSION = {
  '.js': 'javascript', '.jsx': 'javascript', '.ts': 'typescript', '.tsx': 'typescript',
  '.py': 'python', '.java': 'java', '.cpp': 'cpp', '.c': 'c', '.json': 'json',
  '.html': 'html', '.css': 'css', '.md': 'markdown'
}

export const getExtension = (name = '') => {
  const dot = name.lastIndexOf('.')
  return dot === -1 ? '' : name.slice(dot).toLowerCase()
}

export const getCategory = (name) =>
  Object.keys(EXTENSIONS).find((category) => EXTENSIONS[category].includes(getExtension(name))) || null

export const languageFromName = (name) => LANGUAGE_BY_EXTENSION[getExtension(name)] || ''

export const formatSize = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < MB) return `${Math.round(bytes / 1024)} KB`
  return `${Math.round((bytes / MB) * 10) / 10} MB`
}

// Returns an error message, or '' when the file is fine
export const checkFile = (file) => {
  const ext = getExtension(file.name)
  if (BLOCKED.includes(ext)) return `${file.name}: executable files are not allowed`
  const category = getCategory(file.name)
  if (!category) return `${file.name}: this file type is not supported`
  const key = ext === '.gif' ? 'gif' : category
  if (file.size > SIZE_LIMITS[key]) {
    return `${file.name} is too large. Maximum for this type is ${formatSize(SIZE_LIMITS[key])}`
  }
  return ''
}

export const SNIPPET_MAX_BYTES = SIZE_LIMITS.code

// One list of attachments for any post, including posts made before attachments existed
export const getPostAttachments = (post = {}) => {
  if (Array.isArray(post.attachments) && post.attachments.length > 0) return post.attachments
  const list = (post.imageUrl || []).map((url) => ({ url, type: 'image', name: 'image' }))
  if (post.videoUrl) list.push({ url: post.videoUrl, type: 'video', name: 'video' })
  return list
}

const fs = require('fs')
const crypto = require('crypto')
const cloudinary = require('../config/cloudinary')
const {
  validateFile,
  validateSnippet,
  getExtension,
  LANGUAGE_BY_EXTENSION
} = require('./fileValidator')

// Error carrying an HTTP status so controllers can answer with it
class AttachmentError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}

const resourceTypeFor = (category) => {
  if (category === 'image') return 'image'
  if (category === 'video') return 'video'
  return 'raw'
}

const removeTempFiles = (files = []) => {
  files.forEach((file) => fs.unlink(file.path, () => {}))
}

// Snippets arrive as a JSON string in the "snippets" form field
const parseSnippets = (raw) => {
  if (!raw) return []
  let list
  try {
    list = JSON.parse(raw)
  } catch {
    throw new AttachmentError('Code snippets are not valid')
  }
  if (!Array.isArray(list)) throw new AttachmentError('Code snippets are not valid')
  return list.map((snippet) => {
    const check = validateSnippet(snippet)
    if (!check.ok) throw new AttachmentError(check.message)
    return {
      type: 'code',
      name: `snippet.${String(snippet.language || 'txt').toLowerCase().replace(/[^a-z0-9+#-]/g, '')}`,
      size: Buffer.byteLength(snippet.content, 'utf8'),
      mimeType: 'text/plain',
      language: String(snippet.language || '').toLowerCase().slice(0, 30),
      content: snippet.content
    }
  })
}

// Validates, uploads and describes everything attached to a post.
// Returns { attachments, uploaded } - uploaded lists cloud files so a failed save can clean up.
const buildAttachments = async ({ files = [], snippetsRaw, maxFiles }) => {
  const snippets = parseSnippets(snippetsRaw)

  if (files.length + snippets.length > maxFiles) {
    throw new AttachmentError(`You can attach up to ${maxFiles} files`)
  }

  // Check every file before uploading any, so a bad file wastes no cloud calls
  const checked = files.map((file) => {
    const result = validateFile({ originalname: file.originalname, mimetype: file.mimetype, size: file.size })
    if (!result.ok) throw new AttachmentError(result.message)
    return { file, category: result.category, ext: result.ext }
  })

  const uploaded = []
  const attachments = []
  try {
    for (const { file, category, ext } of checked) {
      const resourceType = resourceTypeFor(category)
      const randomName = crypto.randomBytes(12).toString('hex')
      const result = await cloudinary.uploader.upload(file.path, {
        resource_type: resourceType,
        folder: 'langnest/posts',
        // raw files keep their extension so the download opens correctly
        public_id: resourceType === 'raw' ? `${randomName}${ext}` : randomName
      })
      uploaded.push({ publicId: result.public_id, resourceType })

      const attachment = {
        url: result.secure_url,
        publicId: result.public_id,
        type: category,
        name: file.originalname,
        size: file.size,
        mimeType: file.mimetype
      }
      if (category === 'code') {
        attachment.language = LANGUAGE_BY_EXTENSION[getExtension(file.originalname)] || ''
        attachment.content = fs.readFileSync(file.path, 'utf8')
      }
      attachments.push(attachment)
    }
  } catch (error) {
    await destroyUploaded(uploaded)
    throw error
  }

  return { attachments: [...attachments, ...snippets], uploaded }
}

const destroyUploaded = async (items = []) => {
  await Promise.all(
    items
      .filter((item) => item && item.publicId)
      .map((item) =>
        cloudinary.uploader
          .destroy(item.publicId, { resource_type: item.resourceType })
          .catch((error) => console.error('Cloud file delete failed:', error.message))
      )
  )
}

// Stored attachments of a post -> cloud files to delete
const destroyAttachments = (attachments = []) =>
  destroyUploaded(
    attachments
      .filter((item) => item.publicId)
      .map((item) => ({ publicId: item.publicId, resourceType: resourceTypeFor(item.type) }))
  )

// Old fields kept in sync so existing screens (Explore, Profile, cards) keep working
const legacyFields = (attachments) => ({
  imageUrl: attachments.filter((item) => item.type === 'image').map((item) => item.url),
  videoUrl: attachments.find((item) => item.type === 'video')?.url || null
})

module.exports = {
  AttachmentError,
  buildAttachments,
  destroyAttachments,
  destroyUploaded,
  removeTempFiles,
  legacyFields
}

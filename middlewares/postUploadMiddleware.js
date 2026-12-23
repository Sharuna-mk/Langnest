const os = require('os')
const multer = require('multer')
const crypto = require('crypto')
const { validateFile, getExtension, SIZE_LIMITS } = require('../utils/fileValidator')

// Files are only staged in the OS temp folder, then sent to Cloudinary and deleted.
// Random names: the original file name is never used on disk
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, os.tmpdir()),
  filename: (req, file, cb) => {
    cb(null, `POST-${crypto.randomBytes(16).toString('hex')}${getExtension(file.originalname)}`)
  }
})

// Type is checked here; size is checked in the controller once the file is on disk
const fileFilter = (req, file, cb) => {
  const result = validateFile({ originalname: file.originalname, mimetype: file.mimetype })
  if (!result.ok) return cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', result.message), false)
  cb(null, true)
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: SIZE_LIMITS.video }
})

// Wraps multer so every upload problem answers with a 400 and a message the UI can show
const postUpload = (maxFiles) => (req, res, next) => {
  upload.array('uploadImages', maxFiles)(req, res, (error) => {
    if (!error) return next()

    let message = error.message
    if (error.code === 'LIMIT_FILE_SIZE') message = `A file is too large. Maximum is ${SIZE_LIMITS.video / (1024 * 1024)}MB`
    else if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      // multer reports too many files with the field name; our filter puts its own message there
      message = error.field === 'uploadImages' ? `You can attach up to ${maxFiles} files` : error.field
    }
    return res.status(400).json({ message })
  })
}

module.exports = postUpload

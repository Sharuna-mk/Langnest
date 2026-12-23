const multer = require('multer')

module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('audio/')) {
      return callback(null, true)
    }
    return callback(new Error('Only image and audio attachments are supported'))
  }
})
// Accepts one optional profile photo in the "profile" field: PNG, JPEG or WebP, up to 2 MB.
const os = require('node:os')
const crypto = require('node:crypto')
const multer = require('multer')

const MAX_BYTES = 2 * 1024 * 1024
const EXTENSIONS = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp' }

const upload = multer({
    storage: multer.diskStorage({
        destination: os.tmpdir(),
        // Never trust the uploaded name
        filename: (req, file, cb) => cb(null, `ln-profile-${crypto.randomUUID()}${EXTENSIONS[file.mimetype]}`)
    }),
    limits: { fileSize: MAX_BYTES, files: 1 },
    fileFilter: (req, file, cb) => {
        if (EXTENSIONS[file.mimetype]) return cb(null, true)
        const error = new Error('Use a JPG, PNG or WebP image.')
        error.status = 400
        cb(error)
    }
}).single('profile')

const profilePhotoMiddleware = (req, res, next) => {
    upload(req, res, (error) => {
        if (!error) return next()
        if (error instanceof multer.MulterError) {
            const message = error.code === 'LIMIT_FILE_SIZE'
                ? 'The photo must be 2 MB or smaller.'
                : 'Send one photo in the "profile" field.'
            return res.status(400).json({ message })
        }
        if (error.status === 400) return res.status(400).json({ message: error.message })
        console.error('Profile photo upload failed:', error)
        return res.status(500).json({ message: 'Could not read the photo. Try again.' })
    })
}

module.exports = profilePhotoMiddleware

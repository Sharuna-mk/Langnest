//import multer
const os = require('os')
const crypto = require('crypto')
const path = require('path')
const multer = require('multer')

// 1. deskstorage and filename

const storage = multer.diskStorage({
    
    //set destination

    destination:(req,file,cb)=>{
        cb(null,os.tmpdir())//staged only; the controller uploads to Cloudinary
    },

    //to change filename
    filename:(req,file,cb)=>{
        cb(null,`IMG-${crypto.randomBytes(12).toString('hex')}${path.extname(file.originalname).toLowerCase()}`)
    }
}
)

// file filtering - jpg,png, not pdf

const fileFilter = (req, file, cb) => {
  if (
    file.mimetype.startsWith("image") ||
    file.mimetype.startsWith("video")
  ) {
    cb(null, true);
  } else {
    cb(new Error("Only image or video files allowed"), false);
  }
};
const multerConfig = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 }
})

module.exports = multerConfig
//import multer
const multer = require('multer')

// 1. deskstorage and filename

const storage = multer.diskStorage({
    
    //set destination

    destination:(req,file,cb)=>{
        cb(null,'./uploads')//path
    },

    //to change filename
    filename:(req,file,cb)=>{
        cb(null,`IMG-${file.originalname}`)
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
    fileFilter
})

module.exports = multerConfig
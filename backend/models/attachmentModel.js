const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema(
  {
    messageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    fileUrl: {
      type: String,
      required: true,
    },
    publicId: {
      type: String,
    },
    thumbnailUrl: {
      type: String,
    },
    fileType: {
      type: String,
      enum: ['image', 'video', 'audio', 'pdf', 'docx', 'zip', 'other'],
      required: true,
    },
    fileName: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },
    mimeType: {
      type: String,
    },
    duration: {
      type: Number,
    },
    width: {
      type: Number,
    },
    height: {
      type: Number,
    },
    isScanned: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const Attachment = mongoose.model('Attachment', attachmentSchema);

module.exports = Attachment;

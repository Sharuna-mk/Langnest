const cloudinary = require('../config/cloudinary');
const Attachment = require('../models/attachmentModel');

const detectFileType = (mimetype) => {
  if (mimetype.startsWith('image/')) return 'image';
  if (mimetype.startsWith('video/')) return 'video';
  if (mimetype.startsWith('audio/')) return 'audio';
  if (mimetype === 'application/pdf') return 'pdf';
  if (mimetype.startsWith('application/vnd.openxmlformats')) return 'docx';
  if (mimetype === 'application/zip') return 'zip';
  return 'other';
};

const getCloudinaryOptions = (fileType) => {
  if (fileType === 'image') {
    return { resource_type: 'image', folder: 'langnest/messages' };
  }
  if (fileType === 'video') {
    return { resource_type: 'video', folder: 'langnest/messages' };
  }
  if (fileType === 'audio') {
    return { resource_type: 'video', folder: 'langnest/voice-notes' };
  }
  return { resource_type: 'raw', folder: 'langnest/files' };
};

const uploadToCloudinary = (buffer, options) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      resolve(result);
    });
    uploadStream.end(buffer);
  });
};

const processSingleFile = async (file, uploadedBy) => {
  const fileType = detectFileType(file.mimetype);
  const cloudinaryOptions = getCloudinaryOptions(fileType);

  const result = await uploadToCloudinary(file.buffer, cloudinaryOptions);

  const attachmentData = {
    uploadedBy,
    fileUrl: result.secure_url,
    publicId: result.public_id,
    fileType,
    fileName: file.originalname,
    fileSize: file.size,
    mimeType: file.mimetype,
  };

  if (result.width) attachmentData.width = result.width;
  if (result.height) attachmentData.height = result.height;
  if (result.duration) attachmentData.duration = result.duration;

  if (fileType === 'image' && result.eager && result.eager.length > 0) {
    attachmentData.thumbnailUrl = result.eager[0].secure_url;
  }

  const attachment = await Attachment.create(attachmentData);
  return attachment;
};

const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file provided' });
    }

    const uploadedBy = req.user._id;
    const attachment = await processSingleFile(req.file, uploadedBy);

    return res.status(201).json({ attachment });
  } catch (error) {
    console.error('uploadFile error:', error);
    return res.status(500).json({ message: 'File upload failed', error: error.message });
  }
};

const uploadMultiple = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No files provided' });
    }

    if (req.files.length > 10) {
      return res.status(400).json({ message: 'Maximum 10 files allowed per upload' });
    }

    const uploadedBy = req.user._id;

    const attachments = await Promise.all(
      req.files.map((file) => processSingleFile(file, uploadedBy))
    );

    return res.status(201).json({ attachments });
  } catch (error) {
    console.error('uploadMultiple error:', error);
    return res.status(500).json({ message: 'Multiple file upload failed', error: error.message });
  }
};

const deleteFile = async (req, res) => {
  try {
    const { attachmentId } = req.params;
    const userId = req.user._id;

    const attachment = await Attachment.findById(attachmentId);

    if (!attachment) {
      return res.status(404).json({ message: 'Attachment not found' });
    }

    if (attachment.uploadedBy.toString() !== userId.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this attachment' });
    }

    if (attachment.publicId) {
      let resourceType = 'raw';
      if (attachment.fileType === 'image') resourceType = 'image';
      if (attachment.fileType === 'video' || attachment.fileType === 'audio') resourceType = 'video';

      await cloudinary.uploader.destroy(attachment.publicId, { resource_type: resourceType });
    }

    await Attachment.findByIdAndDelete(attachmentId);

    return res.status(200).json({ success: true, message: 'Attachment deleted successfully' });
  } catch (error) {
    console.error('deleteFile error:', error);
    return res.status(500).json({ message: 'File deletion failed', error: error.message });
  }
};

const getSignedUrl = async (req, res) => {
  try {
    const { folder, publicId } = req.query;

    if (!publicId) {
      return res.status(400).json({ message: 'publicId is required' });
    }

    const expiresAt = Math.floor(Date.now() / 1000) + 3600;

    const signedUrl = cloudinary.url(publicId, {
      secure: true,
      sign_url: true,
      expires_at: expiresAt,
      type: 'authenticated',
      ...(folder ? { folder } : {}),
    });

    return res.status(200).json({
      url: signedUrl,
      expiresAt: new Date(expiresAt * 1000).toISOString(),
    });
  } catch (error) {
    console.error('getSignedUrl error:', error);
    return res.status(500).json({ message: 'Failed to generate signed URL', error: error.message });
  }
};

module.exports = {
  uploadFile,
  uploadMultiple,
  deleteFile,
  getSignedUrl,
};

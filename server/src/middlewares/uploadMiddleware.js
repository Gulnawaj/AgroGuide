import multer from 'multer';

/**
 * Configure in-memory storage for file uploads.
 * Memory storage keeps the file buffer in memory (req.file.buffer),
 * which is optimal for passing image data directly to cloud vision APIs (e.g. Gemini).
 */
const storage = multer.memoryStorage();

/**
 * Allowed MIME types for uploaded crop and agricultural diagnosis images.
 */
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * File filter to restrict uploads to JPEG, PNG, and WebP images only.
 */
const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const error = new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname);
    error.message = 'Invalid file type. Only JPEG, PNG, and WebP images are allowed.';
    cb(error, false);
  }
};

/**
 * Configured Multer upload instance:
 * - Storage: In-memory
 * - Limits: 5MB maximum file size
 * - Filter: JPEG, PNG, WebP images only
 */
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
});

export default upload;
export { upload };

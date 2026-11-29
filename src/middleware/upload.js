import path from 'path';
import fs from 'fs';
import multer from 'multer';
import ApiError from '../utils/ApiError.js';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
export const MAX_IMAGE_MB = 5;

/** Keeps the file in memory just long enough to stream it to Cloudinary. */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_MB * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) cb(null, true);
    else cb(new ApiError(400, 'Only JPG, PNG, WebP, AVIF or GIF images can be uploaded'));
  },
});

/** Stores PDF files on disk in uploads/documents. Only one PDF file can be uploaded. */
export const uploadPdf = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.resolve('uploads/documents');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.pdf';
      const cleanName = `company-profile-${Date.now()}${ext}`;
      cb(null, cleanName);
    },
  }),
  limits: { fileSize: 35 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfExt = file.originalname.toLowerCase().endsWith('.pdf');
    if (isPdfMime || isPdfExt) {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'Only PDF documents (.pdf) can be uploaded'));
    }
  },
});

export default upload;

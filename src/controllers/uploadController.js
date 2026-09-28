import env from '../config/env.js';
import { uploadImage, deleteImages } from '../config/cloudinary.js';
import ApiError from '../utils/ApiError.js';

const ensureConfigured = () => {
  if (!env.cloudinaryConfigured) {
    throw new ApiError(503, 'Image uploads are not configured yet — add the CLOUDINARY_* values to the backend .env');
  }
};

/** POST /api/admin/uploads  (multipart, field "images", up to 10 files) → [{ url, publicId }] */
export const uploadImages = async (req, res) => {
  ensureConfigured();
  const files = req.files || [];
  if (!files.length) throw new ApiError(400, 'Choose at least one image');
  const data = await Promise.all(files.map((f) => uploadImage(f.buffer)));
  res.status(201).json({ success: true, data });
};

/** DELETE /api/admin/uploads?publicId=comfortspace/abc — only files inside our folder */
export const deleteUpload = async (req, res) => {
  ensureConfigured();
  const { publicId } = req.query;
  if (!publicId || !String(publicId).startsWith(`${env.CLOUDINARY_FOLDER}/`)) {
    throw new ApiError(400, 'Invalid image id');
  }
  await deleteImages([String(publicId)]);
  res.json({ success: true, data: { publicId } });
};

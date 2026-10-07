import env from '../config/env.js';
import { uploadImage, deleteImages } from '../config/cloudinary.js';
import ApiError from '../utils/ApiError.js';

const ensureConfigured = () => {
  if (!env.cloudinaryConfigured) {
    throw new ApiError(503, 'Image uploads are not configured yet — add the CLOUDINARY_* values to the backend .env');
  }
};

/** Turns a Cloudinary failure into a message the admin can act on. */
const cloudinaryError = (err) => {
  const code = err?.http_code || err?.error?.http_code;
  const detail = err?.error?.message || err?.message || 'unknown error';
  if (code === 403) {
    return new ApiError(
      502,
      'Cloudinary refused the upload: this API key is not allowed to upload. In Cloudinary → Settings → API Keys, use a key with full access (e.g. the Root key) and put its key + secret in the backend .env.'
    );
  }
  if (code === 401) return new ApiError(502, 'Cloudinary rejected the API key or secret — check CLOUDINARY_* in the backend .env.');
  if (code === 420 || code === 429) return new ApiError(502, 'Cloudinary usage limit reached — try again later or check your plan.');
  return new ApiError(502, `Cloudinary upload failed: ${detail}`);
};

/** POST /api/admin/uploads  (multipart, field "images", up to 10 files) → [{ url, publicId }] */
export const uploadImages = async (req, res) => {
  ensureConfigured();
  const files = req.files || [];
  if (!files.length) throw new ApiError(400, 'Choose at least one image');
  let data;
  try {
    data = await Promise.all(files.map((f) => uploadImage(f.buffer)));
  } catch (err) {
    throw cloudinaryError(err);
  }
  res.status(201).json({ success: true, data });
};

/**
 * DELETE /api/admin/uploads?publicId=comfortspace/abc      one image
 * DELETE /api/admin/uploads   { "ids": ["comfortspace/a", …] }  images uploaded in a form that was never saved
 * Only files inside our Cloudinary folder can be removed.
 */
export const deleteUpload = async (req, res) => {
  ensureConfigured();
  const ids = req.body?.ids?.length ? req.body.ids : [req.query.publicId].filter(Boolean);
  const inFolder = (id) => String(id).startsWith(`${env.CLOUDINARY_FOLDER}/`);
  if (!ids.length || !ids.every(inFolder)) throw new ApiError(400, 'Invalid image id');
  await deleteImages(ids.map(String));
  res.json({ success: true, data: { deleted: ids } });
};

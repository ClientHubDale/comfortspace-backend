import { v2 as cloudinary } from 'cloudinary';
import env from './env.js';

if (env.cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
} else {
  console.warn('[Cloudinary] Not configured — image uploads are disabled until CLOUDINARY_* are set in .env');
}

/** Uploads an in-memory image buffer; resolves to { url, publicId }. */
export const uploadImage = (buffer, folder = env.CLOUDINARY_FOLDER) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        // store at most 2400px on the long side, re-encoded at an automatic quality,
        // so full-size phone photos do not bloat the media library
        transformation: [{ width: 2400, height: 2400, crop: 'limit', quality: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });

/** Deletes images by public id. Paths from the website's own /assets have no id and are skipped. */
export const deleteImages = async (publicIds = []) => {
  const ids = publicIds.filter(Boolean);
  if (!ids.length || !env.cloudinaryConfigured) return;
  await Promise.allSettled(ids.map((id) => cloudinary.uploader.destroy(id)));
};

/** Confirms the credentials work; logged at startup so a bad key shows immediately. */
export const verifyCloudinary = async () => {
  if (!env.cloudinaryConfigured) return;
  try {
    await cloudinary.api.ping();
    console.log(`[Cloudinary] Connected: ${env.CLOUDINARY_CLOUD_NAME} (folder "${env.CLOUDINARY_FOLDER}")`);
  } catch (err) {
    const reason = err?.error?.message || err?.message || String(err);
    console.error(`[Cloudinary] Credentials rejected — check CLOUDINARY_* in .env (${reason})`);
  }
};

export default cloudinary;

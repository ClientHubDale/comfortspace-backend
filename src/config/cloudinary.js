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
      { folder, resource_type: 'image' },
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

export default cloudinary;

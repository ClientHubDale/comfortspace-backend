import mongoose from 'mongoose';

/**
 * An image reference. Cloudinary uploads carry a publicId (used to delete the
 * file later); seeded paths such as /assets/images/x.jpg are served by the
 * website itself and have publicId null.
 */
const imageSchema = new mongoose.Schema(
  {
    url: { type: String, trim: true, default: '' },
    publicId: { type: String, default: null },
  },
  { _id: false }
);

export default imageSchema;

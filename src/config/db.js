import mongoose from 'mongoose';
import env from './env.js';

mongoose.set('bufferCommands', false);

const cached = (globalThis.__mongooseCache ??= { conn: null, promise: null });

/** Connects to MongoDB Atlas using a global cache safe for serverless invocations. */
const connectDB = async () => {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(env.MONGO_URI, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 8000,
      })
      .then((conn) => {
        console.log(`[MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`);
        return conn;
      })
      .catch((error) => {
        cached.promise = null;
        console.error(`[MongoDB] Connection error: ${error.message}`);
        console.error('[MongoDB] Check MONGO_URI and that your IP is allowed in Atlas → Network Access.');
        throw error;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
};

export default connectDB;

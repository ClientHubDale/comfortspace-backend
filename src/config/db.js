import mongoose from 'mongoose';
import env from './env.js';

/** Connects to MongoDB Atlas. The process exits if the first connection fails. */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`[MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    console.error(`[MongoDB] Connection error: ${error.message}`);
    console.error('[MongoDB] Check MONGO_URI and that your IP is allowed in Atlas → Network Access.');
    process.exit(1);
  }
};

export default connectDB;

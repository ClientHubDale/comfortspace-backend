import env from './src/config/env.js';
import connectDB from './src/config/db.js';
import app from './src/app.js';
import { verifyCloudinary } from './src/config/cloudinary.js';
import { verifyMailer } from './src/config/mailer.js';
import mongoose from 'mongoose';

if (!process.env.VERCEL) {
  try {
    await connectDB();
  } catch {
    process.exit(1);
  }
  verifyCloudinary(); // logs the result; never blocks startup
  verifyMailer();

  const server = app.listen(env.PORT, () => {
    console.log(`[Server] comfortspace-backend (${env.NODE_ENV}) listening on port ${env.PORT}`);
  });

  /* Stop taking requests, then close the DB — lets Docker restarts finish cleanly */
  const shutdown = (signal) => {
    console.log(`[Server] ${signal} received, shutting down…`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

export default app;

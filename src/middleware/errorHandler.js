import mongoose from 'mongoose';
import multer from 'multer';
import env from '../config/env.js';

export const notFound = (req, res) => {
  const message = `Not found: ${req.method} ${req.originalUrl}`;
  res.locals.errorMessage = message;
  res.status(404).json({ success: false, message });
};

/** Turns every thrown error into a consistent JSON response. */
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  let details = err.details;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = 'Please check the highlighted fields';
    details = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid ${err.path}`;
  } else if (err?.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    message = `That ${field} is already in use`;
    details = { [field]: message };
  } else if (err instanceof multer.MulterError) {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Image is too large (max 5 MB)' : err.message;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON body';
  }

  if (status >= 500) console.error('[Error]', err);
  res.locals.errorMessage = message; // shown on the request's log line

  res.status(status).json({
    success: false,
    message: status >= 500 && env.isProduction ? 'Internal server error' : message,
    ...(details && { details }),
    ...(!env.isProduction && status >= 500 && { stack: err.stack }),
  });
};

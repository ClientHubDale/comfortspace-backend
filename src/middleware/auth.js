import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

/** Allows the request through only with a valid admin token: `Authorization: Bearer <jwt>`. */
export const requireAdmin = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new ApiError(401, 'Authentication required'));

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    if (payload.role !== 'admin') throw new Error('not an admin');
    req.admin = { email: payload.sub };
    next();
  } catch {
    next(new ApiError(401, 'Session expired or invalid — please log in again'));
  }
};

export default requireAdmin;

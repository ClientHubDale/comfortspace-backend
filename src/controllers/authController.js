import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

/** POST /api/auth/login — the single admin account comes from .env */
export const login = async (req, res) => {
  const { email, password } = req.body;

  // always run the hash comparison, so a wrong email takes as long as a wrong password
  const passwordOk = await bcrypt.compare(password, env.ADMIN_PASSWORD_HASH);
  const emailOk = email === env.ADMIN_EMAIL.toLowerCase();
  if (!passwordOk || !emailOk) throw new ApiError(401, 'Incorrect email or password');

  const token = jwt.sign({ sub: env.ADMIN_EMAIL, role: 'admin' }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
  const { exp } = jwt.decode(token);

  res.json({
    success: true,
    data: { token, expiresAt: new Date(exp * 1000).toISOString(), admin: { email: env.ADMIN_EMAIL } },
  });
};

/** GET /api/auth/me — lets the admin panel check a stored token on load */
export const me = (req, res) => {
  res.json({ success: true, data: { admin: req.admin } });
};

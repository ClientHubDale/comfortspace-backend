import { Router } from 'express';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';

import Service from '../models/Service.js';
import Project from '../models/Project.js';
import requireAdmin from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import upload from '../middleware/upload.js';
import { loginSchema, serviceSchema, projectSchema, toggleSchema, reorderSchema } from '../validators/schemas.js';
import { login, me } from '../controllers/authController.js';
import { listServices, getService, listProjects, getProject } from '../controllers/publicController.js';
import { makeAdminCrud } from '../controllers/crudFactory.js';
import { uploadImages, deleteUpload } from '../controllers/uploadController.js';

const router = Router();

/* ---------- health ---------- */
const DB_STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];
router.get('/health', (req, res) => {
  const db = DB_STATES[mongoose.connection.readyState] || 'unknown';
  res.status(db === 'connected' ? 200 : 503).json({
    success: db === 'connected',
    status: db === 'connected' ? 'ok' : 'degraded',
    db,
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

/* ---------- auth ---------- */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => {
    const message = 'Too many login attempts — try again in 15 minutes';
    res.locals.errorMessage = message;
    res.status(429).json({ success: false, message });
  },
});
router.post('/auth/login', loginLimiter, validate(loginSchema), login);
router.get('/auth/me', requireAdmin, me);

/* ---------- public (website) ---------- */
router.get('/services', listServices);
router.get('/services/:slug', getService);
router.get('/projects', listProjects);
router.get('/projects/:slug', getProject);

/* ---------- admin ---------- */
const mountCrud = (path, Model, schema) => {
  const c = makeAdminCrud(Model);
  router.get(`/admin/${path}`, requireAdmin, c.list);
  router.post(`/admin/${path}`, requireAdmin, validate(schema), c.create);
  router.patch(`/admin/${path}/reorder`, requireAdmin, validate(reorderSchema), c.reorder);
  router.get(`/admin/${path}/:id`, requireAdmin, c.get);
  router.put(`/admin/${path}/:id`, requireAdmin, validate(schema), c.update);
  router.patch(`/admin/${path}/:id`, requireAdmin, validate(toggleSchema), c.toggle);
  router.delete(`/admin/${path}/:id`, requireAdmin, c.remove);
};
mountCrud('services', Service, serviceSchema);
mountCrud('projects', Project, projectSchema);

router.post('/admin/uploads', requireAdmin, upload.array('images', 10), uploadImages);
router.delete('/admin/uploads', requireAdmin, deleteUpload);

export default router;

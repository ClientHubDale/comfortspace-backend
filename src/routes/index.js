import { Router } from 'express';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';

import Service from '../models/Service.js';
import Project from '../models/Project.js';
import requireAdmin from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import upload, { uploadPdf } from '../middleware/upload.js';
import { loginSchema, serviceSchema, projectSchema, toggleSchema, reorderSchema, deleteUploadsSchema, leadSchema, leadUpdateSchema } from '../validators/schemas.js';
import { login, me } from '../controllers/authController.js';
import { listServices, getService, listProjects, getProject } from '../controllers/publicController.js';
import { makeAdminCrud } from '../controllers/crudFactory.js';
import { uploadImages, deleteUpload } from '../controllers/uploadController.js';
import { createLead, listLeads, leadSummary, getLead, updateLead, deleteLead, exportLeads } from '../controllers/leadController.js';
import { getPdf, servePdf, uploadOrUpdatePdf, updatePdfDetails, deletePdf } from '../controllers/companyPdfController.js';

const router = Router();

/** Validates the JSON body only when one is sent (DELETE /admin/uploads also accepts ?publicId=). */
const validateOptional = (schema) => (req, res, next) =>
  req.body && Object.keys(req.body).length ? validate(schema)(req, res, next) : next();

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
// browsers keep a copy but check with the server (ETag) before reusing it,
// so admin edits show on the very next page load
router.use(['/services', '/projects'], (req, res, next) => {
  if (req.method === 'GET') res.set('Cache-Control', 'public, no-cache');
  next();
});
router.get('/services', listServices);
router.get('/services/:slug', getService);
router.get('/projects', listProjects);
router.get('/projects/:slug', getProject);
router.get('/company-pdf', getPdf);
router.get('/company-pdf/file', servePdf);

/* ---------- project inquiries (website form) ---------- */
const leadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => {
    const message = 'Too many enquiries from this connection — please call us or try again later';
    res.locals.errorMessage = message;
    res.status(429).json({ success: false, message });
  },
});
router.post('/leads', leadLimiter, validate(leadSchema), createLead);

/* ---------- admin ---------- */
const mountCrud = (path, Model, schema, options) => {
  const c = makeAdminCrud(Model, options);
  router.get(`/admin/${path}`, requireAdmin, c.list);
  router.post(`/admin/${path}`, requireAdmin, validate(schema), c.create);
  router.patch(`/admin/${path}/reorder`, requireAdmin, validate(reorderSchema), c.reorder);
  router.get(`/admin/${path}/:id`, requireAdmin, c.get);
  router.put(`/admin/${path}/:id`, requireAdmin, validate(schema), c.update);
  router.patch(`/admin/${path}/:id`, requireAdmin, validate(toggleSchema), c.toggle);
  router.delete(`/admin/${path}/:id`, requireAdmin, c.remove);
};
mountCrud('services', Service, serviceSchema);
mountCrud('projects', Project, projectSchema, {
  // only one flagship at a time: marking a project clears the flag everywhere else
  afterSave: async (doc) => {
    if (doc.isFlagship) await Project.updateMany({ _id: { $ne: doc._id }, isFlagship: true }, { isFlagship: false });
  },
});

router.get('/admin/leads', requireAdmin, listLeads);
router.get('/admin/leads/summary', requireAdmin, leadSummary);
router.get('/admin/leads/export.csv', requireAdmin, exportLeads);
router.get('/admin/leads/:id', requireAdmin, getLead);
router.patch('/admin/leads/:id', requireAdmin, validate(leadUpdateSchema), updateLead);
router.delete('/admin/leads/:id', requireAdmin, deleteLead);

router.post('/admin/uploads', requireAdmin, upload.array('images', 10), uploadImages);
router.delete('/admin/uploads', requireAdmin, validateOptional(deleteUploadsSchema), deleteUpload);

router.get('/admin/company-pdf', requireAdmin, getPdf);
router.post('/admin/company-pdf', requireAdmin, uploadPdf.single('pdf'), uploadOrUpdatePdf);
router.patch('/admin/company-pdf', requireAdmin, updatePdfDetails);
router.delete('/admin/company-pdf', requireAdmin, deletePdf);

export default router;

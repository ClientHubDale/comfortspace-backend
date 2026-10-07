import Service from '../models/Service.js';
import Project, { PROJECT_CATEGORIES, PROJECT_STATUSES } from '../models/Project.js';
import ApiError from '../utils/ApiError.js';

const PUBLIC_HIDE = '-isPublished -__v';

/** GET /api/services — published services in display order */
export const listServices = async (req, res) => {
  const items = await Service.find({ isPublished: true }).sort({ order: 1, createdAt: 1 }).select(PUBLIC_HIDE);
  res.json({ success: true, data: items });
};

/** GET /api/services/:slug */
export const getService = async (req, res) => {
  const item = await Service.findOne({ slug: req.params.slug, isPublished: true }).select(PUBLIC_HIDE);
  if (!item) throw new ApiError(404, 'Service not found');
  res.json({ success: true, data: item });
};

/** GET /api/projects?category=&featured=true&status=Ongoing — published projects in display order */
export const listProjects = async (req, res) => {
  const filter = { isPublished: true };
  if (req.query.category && PROJECT_CATEGORIES[req.query.category]) filter.category = req.query.category;
  if (req.query.featured === 'true') filter.featured = true;
  if (PROJECT_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  const items = await Project.find(filter).sort({ order: 1, createdAt: 1 }).select(PUBLIC_HIDE);
  res.json({ success: true, data: items });
};

/** GET /api/projects/:slug */
export const getProject = async (req, res) => {
  const item = await Project.findOne({ slug: req.params.slug, isPublished: true }).select(PUBLIC_HIDE);
  if (!item) throw new ApiError(404, 'Project not found');
  res.json({ success: true, data: item });
};

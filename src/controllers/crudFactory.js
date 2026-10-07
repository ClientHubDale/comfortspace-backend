import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';
import { uniqueSlug } from '../utils/slug.js';
import { deleteImages } from '../config/cloudinary.js';

/** Every Cloudinary public id a document references (cover + gallery). */
const imageIds = (doc) =>
  [doc?.image?.publicId, ...(doc?.gallery || []).map((g) => g.publicId)].filter(Boolean);

const findOr404 = async (Model, id) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, `${Model.modelName} not found`);
  const doc = await Model.findById(id);
  if (!doc) throw new ApiError(404, `${Model.modelName} not found`);
  return doc;
};

/**
 * Admin CRUD handlers shared by Services and Projects.
 * Deleting a document, or dropping an image from it, also removes the file
 * from Cloudinary so the media library does not fill up with orphans.
 * `afterSave(doc)` runs after every create / update / toggle (e.g. to keep a
 * single flagship project).
 */
export const makeAdminCrud = (Model, { afterSave = async () => {} } = {}) => ({
  list: async (req, res) => {
    const items = await Model.find().sort({ order: 1, createdAt: 1 });
    res.json({ success: true, data: items });
  },

  get: async (req, res) => {
    res.json({ success: true, data: await findOr404(Model, req.params.id) });
  },

  create: async (req, res) => {
    const body = { ...req.body };
    body.slug = await uniqueSlug(Model, body.slug || body.title);
    if (body.order === undefined) {
      const last = await Model.findOne().sort({ order: -1 }).select('order');
      body.order = last ? last.order + 1 : 0;
    }
    const doc = await Model.create(body);
    await afterSave(doc);
    res.status(201).json({ success: true, data: doc });
  },

  update: async (req, res) => {
    const doc = await findOr404(Model, req.params.id);
    const before = imageIds(doc);
    const body = { ...req.body };
    body.slug = await uniqueSlug(Model, body.slug || doc.slug || body.title, doc._id);
    if (body.order === undefined) body.order = doc.order;

    doc.set(body);
    await doc.save();
    await afterSave(doc);

    const after = new Set(imageIds(doc));
    await deleteImages(before.filter((id) => !after.has(id)));
    res.json({ success: true, data: doc });
  },

  toggle: async (req, res) => {
    const doc = await findOr404(Model, req.params.id);
    doc.set(req.body);
    await doc.save();
    await afterSave(doc);
    res.json({ success: true, data: doc });
  },

  remove: async (req, res) => {
    const doc = await findOr404(Model, req.params.id);
    await doc.deleteOne();
    await deleteImages(imageIds(doc));
    res.json({ success: true, data: { id: doc._id } });
  },

  reorder: async (req, res) => {
    const { ids } = req.body;
    await Model.bulkWrite(ids.map((id, index) => ({ updateOne: { filter: { _id: id }, update: { order: index } } })));
    const items = await Model.find().sort({ order: 1, createdAt: 1 });
    res.json({ success: true, data: items });
  },
});

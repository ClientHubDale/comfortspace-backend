import mongoose from 'mongoose';
import imageSchema from './image.js';

const serviceSchema = new mongoose.Schema(
  {
    // stable URL key; the website builds #svc-<slug> anchors and menu links from it
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    subtitle: { type: String, trim: true, default: '', maxlength: 160 },
    summary: { type: String, trim: true, default: '', maxlength: 1200 },
    features: { type: [String], default: [] },
    icon: { type: String, trim: true, default: 'fa-briefcase' }, // Font Awesome class, e.g. fa-key
    image: { type: imageSchema, default: () => ({}) },
    order: { type: Number, default: 0, index: true },
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

const Service = mongoose.model('Service', serviceSchema);

export default Service;

import mongoose from 'mongoose';
import imageSchema from './image.js';

export const PROJECT_CATEGORIES = {
  'hospitality-retail': 'Hospitality, F&B & Retail',
  'corporate-banking': 'Corporate, Banking & Infrastructure',
};

export const PROJECT_STATUSES = ['Handed Over', 'Ongoing'];

const projectSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    client: { type: String, trim: true, default: '', maxlength: 160 },
    category: { type: String, enum: Object.keys(PROJECT_CATEGORIES), required: true, index: true },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    type: { type: String, trim: true, default: '' },
    status: { type: String, enum: PROJECT_STATUSES, default: 'Handed Over' },
    year: { type: String, trim: true, default: '' },
    image: { type: imageSchema, default: () => ({}) },
    gallery: { type: [imageSchema], default: [] },
    description: { type: String, trim: true, default: '', maxlength: 3000 },
    scope: { type: [String], default: [] },
    featured: { type: Boolean, default: false, index: true },
    // the one project shown as the flagship case study (Home spotlight + Gallery)
    isFlagship: { type: Boolean, default: false, index: true },
    // live site progress, shown in the Turnkey tracker while status is Ongoing
    progress: { type: Number, min: 0, max: 100, default: 0 },
    stage: { type: String, trim: true, default: '', maxlength: 120 },
    order: { type: Number, default: 0, index: true },
    isPublished: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// the website shows this label beside every card; it always follows the category
projectSchema.virtual('categoryLabel').get(function categoryLabel() {
  return PROJECT_CATEGORIES[this.category] || '';
});

const Project = mongoose.model('Project', projectSchema);

export default Project;

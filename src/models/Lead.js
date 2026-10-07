import mongoose from 'mongoose';

export const LEAD_STATUSES = ['New', 'Contacted', 'Quoted', 'Won', 'Lost'];

// the options offered by the website's Project Inquiry form
export const LEAD_SERVICES = [
  'Turnkey Base Projects',
  'Civil Construction',
  'Project Management (PMC)',
  'Fire & Life Safety',
  'Modular Furniture Supply',
  'Post-Handover Support / AMC',
];
export const LEAD_BUDGETS = ['₹15L - ₹30L', '₹30L - ₹75L', '₹75L - ₹1.5 Cr', '₹1.5 Cr+'];

/** A project inquiry sent from the website. */
const leadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    company: { type: String, trim: true, default: '', maxlength: 160 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    service: { type: String, trim: true, default: '' },
    budget: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '', maxlength: 120 },
    message: { type: String, trim: true, default: '', maxlength: 2000 },

    // handled by the team in the admin
    status: { type: String, enum: LEAD_STATUSES, default: 'New' },
    notes: { type: String, trim: true, default: '', maxlength: 4000 },

    source: { type: String, default: 'website' },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '', maxlength: 400 },
  },
  { timestamps: true }
);

leadSchema.index({ status: 1, createdAt: -1 });
leadSchema.index({ createdAt: -1 });

const Lead = mongoose.model('Lead', leadSchema);

export default Lead;

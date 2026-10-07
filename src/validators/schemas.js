import { z } from 'zod';
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from '../models/Project.js';
import { LEAD_STATUSES, LEAD_SERVICES, LEAD_BUDGETS } from '../models/Lead.js';

const text = (max, label) => z.string().trim().max(max, `${label} is too long (max ${max} characters)`);

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug may only contain lowercase letters, numbers and dashes')
  .max(80);

const image = z.object({
  url: z.string().trim().max(1000).default(''),
  publicId: z.string().nullable().optional().default(null),
});

const lines = z.array(z.string().trim().min(1).max(300)).max(30).default([]);

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const serviceSchema = z.object({
  title: text(120, 'Title').min(1, 'Title is required'),
  slug: slug.optional(),
  subtitle: text(160, 'Subtitle').default(''),
  summary: text(1200, 'Summary').default(''),
  features: lines,
  icon: z
    .string()
    .trim()
    .regex(/^fa-[a-z0-9-]+$/, 'Icon must be a Font Awesome name such as fa-key')
    .default('fa-briefcase'),
  image: image.default({}),
  order: z.coerce.number().int().min(0).optional(),
  isPublished: z.boolean().default(true),
});

export const projectSchema = z.object({
  title: text(160, 'Title').min(1, 'Title is required'),
  slug: slug.optional(),
  client: text(160, 'Client').default(''),
  category: z.enum(Object.keys(PROJECT_CATEGORIES), { message: 'Choose a category' }),
  city: text(80, 'City').default(''),
  state: text(80, 'State').default(''),
  type: text(120, 'Project type').default(''),
  status: z.enum(PROJECT_STATUSES).default('Handed Over'),
  year: text(10, 'Year').default(''),
  image: image.default({}),
  gallery: z.array(image).max(20).default([]),
  description: text(3000, 'Description').default(''),
  scope: lines,
  featured: z.boolean().default(false),
  isFlagship: z.boolean().default(false),
  progress: z.coerce.number().int().min(0, 'Progress must be 0–100').max(100, 'Progress must be 0–100').default(0),
  stage: text(120, 'Current stage').default(''),
  order: z.coerce.number().int().min(0).optional(),
  isPublished: z.boolean().default(true),
});

/** For PATCH-style toggles (publish / featured / flagship) sent from the admin lists. */
export const toggleSchema = z
  .object({ isPublished: z.boolean().optional(), featured: z.boolean().optional(), isFlagship: z.boolean().optional() })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

export const reorderSchema = z.object({
  ids: z.array(z.string().regex(/^[a-f0-9]{24}$/, 'Invalid id')).min(1),
});

/** DELETE /admin/uploads body: images uploaded in a form that was never saved. */
export const deleteUploadsSchema = z.object({
  ids: z.array(z.string().min(1).max(300)).min(1).max(50),
});

/** POST /api/leads — the website's Project Inquiry form. */
export const leadSchema = z.object({
  name: text(100, 'Name').min(2, 'Please tell us your name'),
  company: text(160, 'Company').default(''),
  phone: z
    .string()
    .trim()
    .max(30, 'Enter a valid phone number')
    .refine((v) => v.replace(/\D/g, '').length >= 10, 'Enter a valid phone number'),
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(160),
  service: z.enum(LEAD_SERVICES).default(LEAD_SERVICES[0]),
  budget: z.enum(LEAD_BUDGETS).default(LEAD_BUDGETS[1]),
  location: text(120, 'Location').default(''),
  message: text(2000, 'Details').default(''),
  // honeypot: hidden + read-only on the form, so browsers never autofill it — only bots fill it in
  hp_field: z.string().max(500).optional().default(''),
});

/** PATCH /api/admin/leads/:id */
export const leadUpdateSchema = z
  .object({
    status: z.enum(LEAD_STATUSES).optional(),
    notes: text(4000, 'Notes').optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

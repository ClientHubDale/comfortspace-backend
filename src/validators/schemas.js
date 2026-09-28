import { z } from 'zod';
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from '../models/Project.js';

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
  order: z.coerce.number().int().min(0).optional(),
  isPublished: z.boolean().default(true),
});

/** For PATCH-style toggles (publish / featured) sent from the admin lists. */
export const toggleSchema = z
  .object({ isPublished: z.boolean().optional(), featured: z.boolean().optional() })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

export const reorderSchema = z.object({
  ids: z.array(z.string().regex(/^[a-f0-9]{24}$/, 'Invalid id')).min(1),
});

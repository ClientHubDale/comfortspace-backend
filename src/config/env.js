import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

/**
 * Every setting the API reads, validated once at start-up. A missing or
 * malformed value stops the server with a message naming the variable,
 * instead of failing later in the middle of a request.
 */
const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  // set to true only when the API runs behind a reverse proxy / load balancer
  TRUST_PROXY: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),

  MONGO_URI: z
    .string()
    .min(1, 'MONGO_URI is required (your MongoDB Atlas connection string)')
    .regex(/^mongodb(\+srv)?:\/\//, 'MONGO_URI must start with mongodb+srv:// (copy it from Atlas → Connect → Drivers)')
    .refine((v) => !/<[^>]*>/.test(v), 'MONGO_URI still contains a placeholder like <user>, <password> or <cluster> — paste your real Atlas connection string'),

  // comma-separated list of origins allowed to call the API (website + admin)
  CLIENT_URLS: z.string().default('http://localhost:5173,http://localhost:5174'),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('1d'),

  ADMIN_EMAIL: z.string().email('ADMIN_EMAIL must be a valid email address'),
  ADMIN_PASSWORD_HASH: z
    .string()
    .regex(/^\$2[aby]\$\d{2}\$.{53}$/, 'ADMIN_PASSWORD_HASH must be a bcrypt hash — run: npm run hash-password -- "yourPassword"'),

  // Cloudinary is optional at start-up: without it the API runs, and only
  // image uploads answer with a clear "not configured" error.
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CLOUDINARY_FOLDER: z.string().default('comfortspace'),

  // Email alerts for new project inquiries — optional; without them enquiries are
  // still saved and shown in the admin, only the email is skipped.
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  LEAD_ALERT_TO: z.string().optional(),
  // where "Open in admin" links in alert emails point
  ADMIN_URL: z.string().default('http://localhost:5174'),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('\n[Config] The backend .env is incomplete or invalid:\n');
  for (const issue of parsed.error.issues) {
    console.error(`  • ${issue.path.join('.')}: ${issue.message}`);
  }
  console.error('\nCopy .env.example to .env and fill in the values.\n');
  process.exit(1);
}

const env = parsed.data;

export default {
  ...env,
  isProduction: env.NODE_ENV === 'production',
  clientUrls: env.CLIENT_URLS.split(',')
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  cloudinaryConfigured: Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET),
  mailConfigured: Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS),
  adminUrl: env.ADMIN_URL.replace(/\/+$/, ''),
};

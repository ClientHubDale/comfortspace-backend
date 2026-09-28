/**
 * Loads the website's current Services and Projects into MongoDB.
 *   npm run seed            insert anything missing (existing items are left untouched)
 *   npm run seed -- --reset overwrite the seeded items with the original content
 * Safe to run more than once: items are matched by slug.
 */
import mongoose from 'mongoose';
import env from '../src/config/env.js';
import Service from '../src/models/Service.js';
import Project from '../src/models/Project.js';
import { services, projects } from '../src/seed/data.js';

const reset = process.argv.includes('--reset');

const upsertAll = async (Model, items) => {
  let created = 0;
  let updated = 0;
  for (const item of items) {
    const exists = await Model.exists({ slug: item.slug });
    if (!exists) {
      await Model.create(item);
      created += 1;
    } else if (reset) {
      await Model.updateOne({ slug: item.slug }, { $set: item }, { runValidators: true });
      updated += 1;
    }
  }
  console.log(`[Seed] ${Model.modelName}: ${created} created, ${updated} reset, ${items.length - created - updated} left as-is`);
};

try {
  await mongoose.connect(env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  console.log(`[Seed] Connected to ${mongoose.connection.name}${reset ? ' (reset mode)' : ''}`);
  await upsertAll(Service, services);
  await upsertAll(Project, projects);
} catch (error) {
  console.error('[Seed] Failed:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

/**
 * Loads the website's current Services and Projects into MongoDB.
 *   npm run seed                    first run (empty database): load everything.
 *                                   later runs: existing items only get fields they lack (e.g. flagship /
 *                                   progress added later). Items deleted in the admin are NOT re-created.
 *   npm run seed -- --add-missing   also re-create seed items that are missing (e.g. deleted ones)
 *   npm run seed -- --reset         overwrite the seeded items with the original content
 * Safe to run more than once: items are matched by slug.
 */
import mongoose from 'mongoose';
import env from '../src/config/env.js';
import Service from '../src/models/Service.js';
import Project from '../src/models/Project.js';
import { services, projects } from '../src/seed/data.js';

const reset = process.argv.includes('--reset');
const addMissing = reset || process.argv.includes('--add-missing');

const upsertAll = async (Model, items) => {
  let created = 0;
  let updated = 0;
  let filled = 0;
  let skipped = 0;
  // a collection that already has data is managed in the admin — deleted items stay deleted
  const fresh = (await Model.estimatedDocumentCount()) === 0;
  for (const item of items) {
    const exists = await Model.exists({ slug: item.slug });
    if (!exists && (fresh || addMissing)) {
      await Model.create(item);
      created += 1;
    } else if (!exists) {
      skipped += 1;
    } else if (reset) {
      await Model.updateOne({ slug: item.slug }, { $set: item }, { runValidators: true });
      updated += 1;
    } else {
      // add only fields the stored document does not have yet
      const doc = await Model.findOne({ slug: item.slug }).lean();
      const missing = Object.fromEntries(Object.entries(item).filter(([k]) => !(k in doc)));
      if (Object.keys(missing).length) {
        await Model.updateOne({ slug: item.slug }, { $set: missing });
        filled += 1;
      }
    }
  }
  console.log(
    `[Seed] ${Model.modelName}: ${created} created, ${updated} reset, ${filled} given new fields, ${items.length - created - updated - filled - skipped} unchanged${skipped ? `, ${skipped} deleted in admin (left deleted)` : ''}`
  );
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

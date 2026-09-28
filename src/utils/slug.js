import slugify from 'slugify';

/** Returns a slug unused by any other document of `Model` (appends -2, -3… on clashes). */
export const uniqueSlug = async (Model, source, excludeId) => {
  const base = slugify(source || 'item', { lower: true, strict: true, trim: true }).slice(0, 70) || 'item';
  let candidate = base;
  for (let n = 2; ; n += 1) {
    const clash = await Model.exists({ slug: candidate, ...(excludeId && { _id: { $ne: excludeId } }) });
    if (!clash) return candidate;
    candidate = `${base}-${n}`;
  }
};

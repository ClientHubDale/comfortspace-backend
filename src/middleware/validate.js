import ApiError from '../utils/ApiError.js';

/** Validates req.body against a zod schema and replaces it with the parsed (cleaned) value. */
const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || 'body';
      if (!fields[key]) fields[key] = issue.message;
    }
    return next(new ApiError(400, 'Please check the highlighted fields', fields));
  }
  req.body = result.data;
  next();
};

export default validate;

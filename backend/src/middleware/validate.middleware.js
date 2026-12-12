import AppError from '../utils/AppError.js';

/**
 * Validates req.body, req.query, and req.params against a Zod schema.
 */
const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse({
    body: req.body,
    query: req.query,
    params: req.params,
  });

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.slice(1).join('.') || issue.path[0] || 'request',
      message: issue.message,
    }));
    return next(new AppError('Validation failed', 400, errors));
  }

  if (result.data.body) {
    req.body = result.data.body;
  }
  if (result.data.params) {
    req.params = result.data.params;
  }
  if (result.data.query) {
    req.validatedQuery = result.data.query;
  }

  return next();
};

export default validate;


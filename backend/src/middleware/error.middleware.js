import AppError from '../utils/AppError.js';

const formatDuplicateKeyError = (err) => {
  const fields = err.keyValue ? Object.keys(err.keyValue) : [];
  const label = fields.length > 0 ? fields.join(', ') : 'Resource';
  return new AppError(`${label} already exists`, 409);
};

const formatValidationError = (err) => {
  const errors = Object.values(err.errors || {}).map((item) => ({
    field: item.path,
    message: item.message,
  }));
  return new AppError('Validation failed', 400, errors);
};

const normalizeError = (err) => {
  if (err instanceof AppError) {
    return err;
  }

  if (err?.code === 11000) {
    return formatDuplicateKeyError(err);
  }

  if (err?.name === 'ValidationError') {
    return formatValidationError(err);
  }

  if (err?.name === 'CastError') {
    return new AppError(`Invalid ${err.path || 'identifier'}`, 400);
  }

  if (err instanceof SyntaxError && err?.status === 400 && 'body' in err) {
    return new AppError('Invalid JSON payload', 400);
  }

  if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError') {
    return new AppError('Invalid or expired authentication token', 401);
  }

  return null;
};

const errorHandler = (err, _req, res, _next) => {
  const normalized = normalizeError(err);

  if (normalized) {
    const payload = {
      success: false,
      message: normalized.message,
      ...(normalized.errors?.length ? { errors: normalized.errors } : {}),
    };
    return res.status(normalized.statusCode).json(payload);
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('Unhandled error:', err.message);
  }

  return res.status(500).json({
    success: false,
    message: 'Internal Server Error',
  });
};

export default errorHandler;


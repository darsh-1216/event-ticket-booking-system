import AppError from '../utils/AppError.js';

const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required', 401));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(new AppError('Forbidden: insufficient permissions', 403));
  }

  return next();
};

export default authorizeRoles;


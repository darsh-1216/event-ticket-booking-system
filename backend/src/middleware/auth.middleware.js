import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  const parts = authHeader ? authHeader.trim().split(/\s+/) : [];

  if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
    throw new AppError('Authentication required', 401);
  }

  const token = parts[1];
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError('JWT_SECRET environment variable is not configured', 500);
  }

  const payload = jwt.verify(token, secret);
  const user = await User.findById(payload.sub);

  if (!user) {
    throw new AppError('User associated with this token no longer exists', 401);
  }

  req.user = user;
  next();
});

export default authenticate;


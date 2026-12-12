import asyncHandler from '../utils/asyncHandler.js';
import { registerUser } from '../services/auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const result = await registerUser(req.body);

  res.status(201).json({
    success: true,
    data: result,
  });
});


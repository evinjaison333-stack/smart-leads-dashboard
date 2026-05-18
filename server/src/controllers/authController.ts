import { Request, Response } from 'express';
import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { successResponse } from '../utils/ApiResponse.js';
import { ApiError } from '../utils/ApiError.js';

const signToken = (userId: string, role: string) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured');
  const options: SignOptions = {
    expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as SignOptions['expiresIn'],
  };
  return jwt.sign({ userId, role }, secret, options);
};

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, role } = req.body as {
    name: string;
    email: string;
    password: string;
    role: string;
  };

  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(400, 'Email already registered');

  const user = await User.create({ name, email, password, role });
  const token = signToken(String(user._id), user.role);

  // #region agent log
  try {
    const logPath = join(process.cwd(), '..', '.cursor', 'debug-f5bf7f.log');
    mkdirSync(dirname(logPath), { recursive: true });
    appendFileSync(
      logPath,
      JSON.stringify({
        sessionId: 'f5bf7f',
        hypothesisId: 'H4',
        location: 'authController.ts:register',
        message: 'register_success',
        data: { userId: String(user._id), role: user.role },
        timestamp: Date.now(),
      }) + '\n'
    );
  } catch {
    /* ignore */
  }
  // #endregion

  res.status(201).json(
    successResponse(
      {
        token,
        user: {
          _id: String(user._id),
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
        },
      },
      'Registered successfully'
    )
  );
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body as { email: string; password: string };

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = signToken(String(user._id), user.role);

  res.status(200).json(
    successResponse({
      token,
      user: {
        _id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
    })
  );
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new ApiError(401, 'Not authenticated');
  res.status(200).json(successResponse(req.user));
});

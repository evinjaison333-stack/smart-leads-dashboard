import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ApiError } from '../utils/ApiError.js';
import { User } from '../models/User.js';

interface JwtPayload {
  userId: string;
  role: string;
}

export const protect = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    let token: string | undefined;
    if (req.headers.authorization?.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) throw new ApiError(401, 'Not authorized, no token');

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET as string
    ) as JwtPayload;

    const user = await User.findById(decoded.userId).select('-password').lean();

    if (!user) throw new ApiError(401, 'User not found');

    req.user = user as unknown as NonNullable<Express.Request['user']>;
    next();
  } catch {
    next(new ApiError(401, 'Not authorized, token failed'));
  }
};

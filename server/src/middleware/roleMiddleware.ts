import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError.js';
import { UserRole } from '../types/user.types.js';

export const requireRole =
  (...roles: UserRole[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role as UserRole)) {
      return next(new ApiError(403, 'Forbidden: insufficient permissions'));
    }
    next();
  };

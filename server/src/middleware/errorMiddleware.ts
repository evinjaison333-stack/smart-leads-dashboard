import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';

export const errorMiddleware = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      statusCode: err.statusCode,
    });
  }

  const message =
    err instanceof Error ? err.message : 'Internal server error';
  console.error(err);
  return res.status(500).json({
    success: false,
    message,
    statusCode: 500,
  });
};

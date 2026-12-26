import { Request, Response, NextFunction } from 'express';

interface ApiError extends Error {
  statusCode?: number;
  status?: number;
  type?: string;
  errors?: Array<{ field: string; message: string }>;
}

const isInvalidJsonError = (err: ApiError): boolean =>
  err.type === 'entity.parse.failed' ||
  (err instanceof SyntaxError && err.status === 400 && 'body' in err);

export const errorHandler = (
  err: ApiError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error('Error:', {
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    errors: err.errors
  });

  const invalidJson = isInvalidJsonError(err);

  // Default to 500 server error
  const statusCode = invalidJson ? 400 : err.statusCode || 500;
  
  res.status(statusCode).json({
    success: false,
    error: {
      message: invalidJson ? 'Invalid JSON body' : err.message || 'An unexpected error occurred',
      ...(err.errors && { errors: err.errors }),
      ...(process.env.NODE_ENV === 'development' && !invalidJson && { stack: err.stack })
    }
  });
};

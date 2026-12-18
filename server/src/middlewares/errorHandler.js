import multer from 'multer';
import { Prisma } from '@prisma/client';

/**
 * Global Express error handling middleware.
 *
 * Requirements addressed:
 * - Exports default error handler middleware (err, req, res, next).
 * - Handles Multer errors (file too large, invalid type) with 400.
 * - Handles Prisma errors (PrismaClientKnownRequestError) with appropriate status codes.
 * - Handles generic errors with 500.
 * - Logs errors server-side with context.
 * - Never leaks stack traces, sensitive database credentials, or secret keys to the client.
 * - Always returns { error: "user-friendly message" }.
 */
const errorHandler = (err, req, res, next) => {
  // Server-side error logging for debugging and audit
  console.error('[ServerError]', {
    name: err?.name,
    message: err?.message,
    code: err?.code,
    stack: err?.stack,
    url: req?.originalUrl || req?.url,
    method: req?.method,
  });

  // Handle Multer-specific errors (file size limit, file type limit, unexpected fields)
  if (err instanceof multer.MulterError || err?.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File size exceeds 5MB limit' });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        error: err.message || 'Invalid file type or unexpected upload field',
      });
    }
    return res.status(400).json({
      error: err.message || 'File upload error',
    });
  }

  // Handle custom file type errors thrown during upload filtering
  if (
    err?.code === 'INVALID_FILE_TYPE' ||
    err?.message?.toLowerCase().includes('invalid file type')
  ) {
    return res.status(400).json({
      error: err.message || 'Invalid file type. Only JPEG, PNG, and WebP images are allowed.',
    });
  }

  // Handle Prisma Known Request Errors (PrismaClientKnownRequestError)
  const isPrismaKnownError =
    (Prisma?.PrismaClientKnownRequestError &&
      err instanceof Prisma.PrismaClientKnownRequestError) ||
    err?.name === 'PrismaClientKnownRequestError';

  if (isPrismaKnownError) {
    switch (err.code) {
      case 'P2002': {
        // Unique constraint violation (e.g. duplicate email or farm name)
        const target = Array.isArray(err.meta?.target)
          ? err.meta.target.join(', ')
          : err.meta?.target;
        const message = target
          ? `A record with this ${target} already exists`
          : 'A record with this information already exists';
        return res.status(409).json({ error: message });
      }
      case 'P2025': {
        // Record not found
        return res.status(404).json({ error: 'Requested record not found' });
      }
      case 'P2003': {
        // Foreign key constraint failed
        return res.status(400).json({
          error: 'Invalid reference: related record does not exist',
        });
      }
      case 'P2000': {
        // Value too long for column
        return res.status(400).json({
          error: 'Input value exceeds maximum allowed length',
        });
      }
      case 'P2001': {
        // Record not found in where query
        return res.status(404).json({ error: 'Record not found' });
      }
      case 'P2014': {
        // Relation violation
        return res.status(400).json({
          error: 'The requested operation violates a relationship constraint',
        });
      }
      case 'P2011': {
        // Null constraint violation
        return res.status(400).json({
          error: 'A required field cannot be empty',
        });
      }
      case 'P2012': {
        // Missing required value
        return res.status(400).json({
          error: 'Missing required value for database field',
        });
      }
      default: {
        return res.status(400).json({
          error: 'Database operation failed',
        });
      }
    }
  }

  // Handle Prisma Validation Errors
  const isPrismaValidationError =
    (Prisma?.PrismaClientValidationError &&
      err instanceof Prisma.PrismaClientValidationError) ||
    err?.name === 'PrismaClientValidationError';

  if (isPrismaValidationError) {
    return res.status(400).json({ error: 'Invalid input data provided' });
  }

  // Handle custom status errors (e.g., 400, 401, 403, 404, 422 explicitly set on error object)
  const statusCode = Number(err?.statusCode || err?.status);
  if (!Number.isNaN(statusCode) && statusCode >= 400 && statusCode < 500) {
    return res.status(statusCode).json({
      error: err.message || 'Client error',
    });
  }

  // Handle generic and unhandled errors (500 Internal Server Error)
  // Ensure stack traces and credentials are never exposed
  return res.status(500).json({ error: 'Internal server error' });
};

export default errorHandler;

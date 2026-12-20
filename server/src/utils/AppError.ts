export class AppError extends Error {
  public readonly statusCode: number
  public readonly code: string
  public readonly isOperational = true
  public readonly details?: unknown

  constructor(statusCode: number, message: string, code = 'ERROR', details?: unknown) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    this.details = details
    Error.captureStackTrace?.(this, AppError)
  }

  static badRequest(message: string, details?: unknown) {
    return new AppError(400, message, 'BAD_REQUEST', details)
  }

  static unauthorized(message = 'Authentication required') {
    return new AppError(401, message, 'UNAUTHORIZED')
  }

  static forbidden(message = 'You do not have permission to perform this action') {
    return new AppError(403, message, 'FORBIDDEN')
  }

  static notFound(message = 'Resource not found') {
    return new AppError(404, message, 'NOT_FOUND')
  }

  static conflict(message: string) {
    return new AppError(409, message, 'CONFLICT')
  }

  static tooMany(message = 'Too many requests. Please try again later.') {
    return new AppError(429, message, 'RATE_LIMITED')
  }

  static serviceUnavailable(message = 'Service temporarily unavailable') {
    return new AppError(503, message, 'SERVICE_UNAVAILABLE')
  }
}

import mongoose from 'mongoose';
import { MulterError } from 'multer';
import { AppError } from '../utils/AppError.js';
export function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        next(err);
        return;
    }
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            success: false,
            code: err.code,
            message: err.message,
            ...(err.details ? { details: err.details } : {}),
        });
        return;
    }
    if (err instanceof MulterError) {
        const message = err.code === 'LIMIT_FILE_SIZE'
            ? 'Uploaded file exceeds the maximum allowed size.'
            : err.message || 'File upload failed.';
        res.status(400).json({ success: false, code: 'UPLOAD_ERROR', message });
        return;
    }
    if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).json({
            success: false,
            code: 'INVALID_JSON',
            message: 'Invalid JSON request body.',
        });
        return;
    }
    if (err instanceof mongoose.Error.ValidationError) {
        const first = Object.values(err.errors)[0]?.message || 'Validation failed.';
        res.status(400).json({ success: false, code: 'VALIDATION_ERROR', message: first });
        return;
    }
    if (err instanceof mongoose.Error.CastError) {
        res.status(400).json({
            success: false,
            code: 'INVALID_ID',
            message: 'Invalid resource identifier.',
        });
        return;
    }
    const mongoErr = err;
    if (mongoErr?.code === 11000) {
        const keys = Object.keys(mongoErr.keyPattern || {});
        console.warn(`[Error] Duplicate key on ${req.method} ${req.originalUrl}:`, keys);
        const message = keys.includes('orderId')
            ? 'A revenue entry for this order already exists.'
            : keys.includes('email')
                ? 'An account with this email already exists.'
                : keys.includes('slug')
                    ? 'A record with this URL slug already exists.'
                    : 'A record with this unique value already exists.';
        res.status(409).json({
            success: false,
            code: 'DUPLICATE_RESOURCE',
            message,
        });
        return;
    }
    if (mongoErr?.message === 'Not allowed by CORS') {
        res.status(403).json({
            success: false,
            code: 'CORS_FORBIDDEN',
            message: 'Origin not allowed by CORS.',
        });
        return;
    }
    console.error(`[Error] ${req.method} ${req.originalUrl}`, err);
    res.status(500).json({
        success: false,
        code: 'INTERNAL_ERROR',
        message: 'An unexpected server error occurred.',
    });
}
//# sourceMappingURL=errorHandler.js.map
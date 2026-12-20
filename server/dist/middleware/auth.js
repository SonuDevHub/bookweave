import jwt from 'jsonwebtoken';
import { COOKIE_NAMES } from '../constants/index.js';
import { getEnv } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
export function signUserToken(userId, tokenVersion) {
    const env = getEnv();
    return jwt.sign({ sub: userId, type: 'user', tv: tokenVersion }, env.JWT_SECRET, {
        expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    });
}
export function setUserCookie(res, token) {
    const env = getEnv();
    res.cookie(COOKIE_NAMES.USER_SESSION, token, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60 * 1000,
    });
}
export function clearUserCookie(res) {
    const env = getEnv();
    res.clearCookie(COOKIE_NAMES.USER_SESSION, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
    });
}
function extractToken(req) {
    const cookieToken = req.cookies?.[COOKIE_NAMES.USER_SESSION];
    if (typeof cookieToken === 'string' && cookieToken.trim())
        return cookieToken.trim();
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
        return authHeader.slice(7).trim() || null;
    }
    return null;
}
async function resolveUser(token) {
    const env = getEnv();
    const payload = jwt.verify(token, env.JWT_SECRET);
    if (!payload || payload.type !== 'user' || !payload.sub) {
        return null;
    }
    const user = await User.findById(payload.sub)
        .select('name email isAuthor authorProfileId tokenVersion isBlocked')
        .lean();
    if (!user || user.isBlocked || user.tokenVersion !== payload.tv) {
        return null;
    }
    return {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        isAuthor: user.isAuthor,
        authorProfileId: user.authorProfileId ? user.authorProfileId.toString() : null,
        tokenVersion: user.tokenVersion,
    };
}
export async function requireUser(req, _res, next) {
    try {
        const token = extractToken(req);
        if (!token)
            return next(AppError.unauthorized('Please sign in to continue.'));
        const resolved = await resolveUser(token);
        if (!resolved)
            return next(AppError.unauthorized('Your session has expired. Please sign in again.'));
        req.user = resolved;
        return next();
    }
    catch {
        return next(AppError.unauthorized('Invalid or expired session.'));
    }
}
export async function optionalUser(req, _res, next) {
    try {
        const token = extractToken(req);
        if (token) {
            const resolved = await resolveUser(token);
            if (resolved)
                req.user = resolved;
        }
    }
    catch {
        // Ignore invalid optional token
    }
    return next();
}
export function requireAuthor(req, _res, next) {
    if (!req.user)
        return next(AppError.unauthorized('Please sign in to continue.'));
    if (!req.user.isAuthor) {
        return next(AppError.forbidden('Activate your author profile first to access Author Studio.'));
    }
    return next();
}
//# sourceMappingURL=auth.js.map
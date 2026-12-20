import jwt from 'jsonwebtoken';
import { COOKIE_NAMES } from '../constants/index.js';
import { getEnv } from '../config/env.js';
import { Admin } from '../models/Admin.js';
import { Role, buildFullPermissions } from '../models/Role.js';
import { AppError } from '../utils/AppError.js';
export function signAdminToken(adminId, role, tokenVersion) {
    const env = getEnv();
    return jwt.sign({ sub: adminId, type: 'admin', role, tv: tokenVersion }, env.resolvedAdminJwtSecret, { expiresIn: env.ADMIN_JWT_EXPIRES_IN });
}
export function setAdminCookie(res, token) {
    const env = getEnv();
    res.cookie(COOKIE_NAMES.ADMIN_SESSION, token, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/admin/api',
        maxAge: 24 * 60 * 60 * 1000,
    });
}
export function clearAdminCookie(res) {
    const env = getEnv();
    res.clearCookie(COOKIE_NAMES.ADMIN_SESSION, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/admin/api',
    });
}
function extractAdminToken(req) {
    const cookieToken = req.cookies?.[COOKIE_NAMES.ADMIN_SESSION];
    if (typeof cookieToken === 'string' && cookieToken.trim())
        return cookieToken.trim();
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
        return authHeader.slice(7).trim() || null;
    }
    return null;
}
export async function resolveAdminPermissions(admin) {
    // Legacy bootstrap super admins (role === 'super_admin' with no roleId yet) also stay safe
    const isSuperAdmin = Boolean(admin.isSuperAdmin || (!admin.roleId && admin.role === 'super_admin'));
    if (isSuperAdmin) {
        return {
            isSuperAdmin: true,
            roleName: 'Super Admin',
            permissions: buildFullPermissions(),
        };
    }
    if (!admin.roleId) {
        return { isSuperAdmin: false, roleName: 'Unassigned', permissions: {} };
    }
    const roleDoc = await Role.findById(admin.roleId).lean();
    if (!roleDoc || !roleDoc.isActive) {
        return { isSuperAdmin: false, roleName: roleDoc?.name || 'Inactive Role', permissions: {} };
    }
    if (roleDoc.isSystem && roleDoc.slug === 'super-admin') {
        return {
            isSuperAdmin: true,
            roleName: roleDoc.name,
            permissions: buildFullPermissions(),
        };
    }
    return {
        isSuperAdmin: false,
        roleName: roleDoc.name,
        permissions: roleDoc.permissions || {},
    };
}
export async function requireAdmin(req, _res, next) {
    try {
        const token = extractAdminToken(req);
        if (!token)
            return next(AppError.unauthorized('Administrator authentication required.'));
        const env = getEnv();
        const payload = jwt.verify(token, env.resolvedAdminJwtSecret);
        if (!payload || payload.type !== 'admin' || !payload.sub) {
            return next(AppError.unauthorized('Invalid administrator session.'));
        }
        const admin = await Admin.findById(payload.sub)
            .select('name email role roleId isSuperAdmin isActive tokenVersion')
            .lean();
        if (!admin || !admin.isActive || (admin.tokenVersion ?? 0) !== (payload.tv ?? 0)) {
            return next(AppError.unauthorized('Administrator session expired. Please sign in again.'));
        }
        const resolved = await resolveAdminPermissions(admin);
        req.admin = {
            id: admin._id.toString(),
            email: admin.email,
            name: admin.name || 'Administrator',
            role: admin.role || 'super_admin',
            roleId: admin.roleId ? admin.roleId.toString() : null,
            roleName: resolved.roleName,
            isSuperAdmin: resolved.isSuperAdmin,
            permissions: resolved.permissions,
            tokenVersion: admin.tokenVersion ?? 0,
        };
        return next();
    }
    catch {
        return next(AppError.unauthorized('Invalid or expired administrator session.'));
    }
}
export function requirePermission(module, action) {
    return (req, _res, next) => {
        if (!req.admin)
            return next(AppError.unauthorized('Administrator authentication required.'));
        if (req.admin.isSuperAdmin)
            return next();
        const allowed = req.admin.permissions?.[module];
        if (Array.isArray(allowed) && allowed.includes(action)) {
            return next();
        }
        return next(AppError.forbidden(`Your role (${req.admin.roleName}) does not have "${action}" permission for "${module}".`));
    };
}
//# sourceMappingURL=adminAuth.js.map
import { AuditLog } from '../models/AuditLog.js';
export async function recordAuditLog(req, input) {
    try {
        await AuditLog.create({
            adminId: req.admin?.id ?? null,
            adminEmail: req.admin?.email ?? '',
            action: input.action,
            entityType: input.entityType,
            entityId: input.entityId ?? '',
            summary: input.summary,
            before: input.before ?? null,
            after: input.after ?? null,
            ip: req.ip || '',
            userAgent: (req.headers['user-agent'] || '').slice(0, 240),
        });
    }
    catch (err) {
        console.error('[AuditLog] Failed to record log:', err.message);
    }
}
//# sourceMappingURL=auditLog.js.map
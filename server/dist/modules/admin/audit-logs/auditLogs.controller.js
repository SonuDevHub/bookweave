import { AuditLog } from '../../../models/AuditLog.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { escapeRegex } from '../../../utils/security.js';
import { parsePaging } from '../admin.utils.js';
export const listAuditLogs = asyncHandler(async (req, res) => {
    const { page, limit, skip, search } = parsePaging(req.query);
    const filter = {};
    if (search) {
        const rx = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ adminEmail: rx }, { action: rx }, { summary: rx }];
    }
    const [logs, totalCount] = await Promise.all([
        AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        AuditLog.countDocuments(filter),
    ]);
    return res.status(200).json({ success: true, data: logs, totalCount, page, limit });
});
//# sourceMappingURL=auditLogs.controller.js.map
import { getOrCreateSiteSettings, SiteSettings } from '../../../models/SiteSettings.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { recordAuditLog } from '../../../middleware/auditLog.js';
import { invalidateSeoCache } from '../../seo/seo.service.js';
export const getSettings = asyncHandler(async (_req, res) => {
    const settings = await getOrCreateSiteSettings();
    return res.status(200).json({ success: true, data: settings });
});
export const updateSettings = asyncHandler(async (req, res) => {
    const current = await getOrCreateSiteSettings();
    const update = { ...req.body };
    if (req.body.exchangeRates)
        update.ratesUpdatedAt = new Date();
    const updated = await SiteSettings.findByIdAndUpdate(current._id, { $set: update }, { new: true, runValidators: true });
    invalidateSeoCache();
    await recordAuditLog(req, {
        action: 'settings.update',
        entityType: 'settings',
        entityId: String(current._id),
        summary: 'Updated global site settings',
        after: req.body,
    });
    return res.status(200).json({ success: true, message: 'Settings saved.', data: updated });
});
//# sourceMappingURL=settings.controller.js.map
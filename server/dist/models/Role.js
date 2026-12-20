import mongoose, { Schema } from 'mongoose';
export const ADMIN_MODULES = [
    'dashboard',
    'books',
    'authors',
    'enquiries',
    'revenue',
    'payouts',
    'orders',
    'reviews',
    'users',
    'roles',
    'subadmins',
    'newsletter',
    'settings',
    'audit_logs',
];
export const ADMIN_ACTIONS = ['view', 'create', 'edit', 'delete', 'export', 'approve'];
export const ADMIN_MODULE_META = [
    { key: 'dashboard', label: 'Dashboard', description: 'KPI metrics and activity summary', actions: ['view'] },
    { key: 'books', label: 'Books & Submissions', description: 'Catalogue CRUD, PDFs & review decisions', actions: ['view', 'create', 'edit', 'delete', 'approve'] },
    { key: 'authors', label: 'Authors', description: 'Author directory and profiles', actions: ['view', 'create', 'edit', 'delete'] },
    { key: 'enquiries', label: 'Enquiries', description: 'Author publishing enquiries', actions: ['view', 'edit', 'delete', 'export'] },
    { key: 'revenue', label: 'Revenue Ledger', description: 'Monthly royalty entries across channels', actions: ['view', 'create', 'edit', 'delete', 'export'] },
    { key: 'payouts', label: 'Payouts', description: 'Author payout settlements', actions: ['view', 'create', 'edit', 'approve'] },
    { key: 'orders', label: 'Orders & Invoices', description: 'Order confirmation & PDF invoices', actions: ['view', 'edit', 'approve', 'export'] },
    { key: 'reviews', label: 'Reviews', description: 'Reader review moderation', actions: ['view', 'approve', 'delete'] },
    { key: 'users', label: 'Users', description: 'Registered readers & authors', actions: ['view', 'create', 'edit'] },
    { key: 'roles', label: 'Roles (RBAC)', description: 'Role definitions & permission matrices', actions: ['view', 'create', 'edit', 'delete'] },
    { key: 'subadmins', label: 'Sub-Admins', description: 'Team administrator accounts', actions: ['view', 'create', 'edit', 'delete'] },
    { key: 'newsletter', label: 'Newsletter', description: 'Email subscriber management', actions: ['view', 'delete', 'export'] },
    { key: 'settings', label: 'Settings', description: 'Site, tax/GST, FX rates & SEO defaults', actions: ['view', 'edit'] },
    { key: 'audit_logs', label: 'Audit Logs', description: 'Immutable admin activity trail', actions: ['view'] },
];
export function buildFullPermissions() {
    const map = {};
    for (const mod of ADMIN_MODULE_META) {
        map[mod.key] = [...mod.actions];
    }
    return map;
}
const roleSchema = new Schema({
    name: { type: String, required: true, unique: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '', trim: true, maxlength: 300 },
    isSystem: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    permissions: { type: Schema.Types.Mixed, default: {} },
    createdBy: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
}, { timestamps: true });
roleSchema.index({ isActive: 1, name: 1 });
export const Role = mongoose.model('Role', roleSchema);
export async function ensureSuperAdminRole() {
    const existing = await Role.findOne({ slug: 'super-admin' });
    if (existing) {
        // Keep system super-admin permissions up to date when new modules are added
        existing.permissions = buildFullPermissions();
        existing.isSystem = true;
        existing.isActive = true;
        await existing.save();
        return existing;
    }
    return Role.create({
        name: 'Super Admin',
        slug: 'super-admin',
        description: 'Full unrestricted access to every BookWeave admin module.',
        isSystem: true,
        isActive: true,
        permissions: buildFullPermissions(),
    });
}
export default Role;
//# sourceMappingURL=Role.js.map
import bcrypt from 'bcryptjs';
import { getEnv } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Admin } from '../models/Admin.js';
import { ensureSuperAdminRole } from '../models/Role.js';
import { pickAvatarColor } from '../utils/avatarColor.js';
async function run() {
    const env = getEnv();
    const resetPassword = process.argv.includes('--reset-password');
    if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
        throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env');
    }
    if (env.ADMIN_PASSWORD.length < 8) {
        throw new Error('ADMIN_PASSWORD must be at least 8 characters long');
    }
    await connectDB();
    const superRole = await ensureSuperAdminRole();
    const email = env.ADMIN_EMAIL.trim().toLowerCase();
    const existing = await Admin.findOne({ email });
    if (existing) {
        existing.roleId = superRole._id;
        existing.isSuperAdmin = true;
        if (!existing.avatarColor)
            existing.avatarColor = pickAvatarColor(email);
        if (resetPassword) {
            existing.passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 12);
            existing.tokenVersion = (existing.tokenVersion ?? 0) + 1;
            existing.isActive = true;
        }
        await existing.save();
        console.log(resetPassword
            ? `[createAdmin] Updated password & Super Admin role for "${email}".`
            : `[createAdmin] Admin "${email}" already exists (Super Admin role ensured; password untouched).`);
        return;
    }
    await Admin.create({
        name: 'Administrator',
        email,
        passwordHash: await bcrypt.hash(env.ADMIN_PASSWORD, 12),
        role: 'super_admin',
        roleId: superRole._id,
        isSuperAdmin: true,
        isActive: true,
        avatarColor: pickAvatarColor(email),
        tokenVersion: 0,
    });
    console.log(`[createAdmin] Created super_admin "${email}".`);
}
run()
    .catch((err) => {
    console.error('[createAdmin] Failed:', err.message);
    process.exitCode = 1;
})
    .finally(async () => {
    await disconnectDB();
});
//# sourceMappingURL=createAdmin.js.map
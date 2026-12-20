import { connectDB, disconnectDB } from '../config/db.js';
import { Admin } from '../models/Admin.js';
import { User } from '../models/User.js';
import { Author } from '../models/Author.js';
import { Book } from '../models/Book.js';
import { ensureSuperAdminRole } from '../models/Role.js';
import { getOrCreateSiteSettings } from '../models/SiteSettings.js';
import { generateUniqueSlug } from '../utils/slugify.js';
import { pickAvatarColor } from '../utils/avatarColor.js';
const isDryRun = process.argv.includes('--dry-run');
async function run() {
    console.log(`[migrate] Mode: ${isDryRun ? 'DRY-RUN (no writes)' : 'APPLY'}`);
    await connectDB();
    // 1. Ensure system Super Admin RBAC role exists
    let superRoleId = null;
    if (!isDryRun) {
        const superRole = await ensureSuperAdminRole();
        superRoleId = superRole._id;
        console.log(`[migrate] Ensured "Super Admin" role (${superRoleId}).`);
    }
    else {
        console.log('[migrate] Would ensure "Super Admin" system role.');
    }
    // 2. Admins: link existing admins to Super Admin role, set avatarColor, unset legacy OTP fields
    const admins = await Admin.find();
    for (const admin of admins) {
        const setFields = {};
        if (!admin.roleId && superRoleId)
            setFields.roleId = superRoleId;
        if (admin.role === 'super_admin' && !admin.isSuperAdmin)
            setFields.isSuperAdmin = true;
        if (admin.isActive === undefined)
            setFields.isActive = true;
        if (admin.tokenVersion === undefined)
            setFields.tokenVersion = 0;
        if (!admin.avatarColor)
            setFields.avatarColor = pickAvatarColor(admin.email);
        if (!isDryRun) {
            await Admin.collection.updateOne({ _id: admin._id }, {
                ...(Object.keys(setFields).length ? { $set: setFields } : {}),
                $unset: {
                    resetOtpHash: '',
                    resetOtpExpiresAt: '',
                    resetOtpAttempts: '',
                    resetTokenHash: '',
                    resetTokenExpiresAt: '',
                },
            });
        }
    }
    console.log(`[migrate] Processed ${admins.length} admin account(s) (RBAC linked + legacy OTP fields removed).`);
    // 3. Users: backfill avatarColor & unset legacy embedded OTP fields
    const users = await User.find();
    for (const user of users) {
        if (!isDryRun) {
            await User.collection.updateOne({ _id: user._id }, {
                ...(!user.avatarColor ? { $set: { avatarColor: pickAvatarColor(user.email) } } : {}),
                $unset: {
                    verificationOtpHash: '',
                    verificationOtpExpiresAt: '',
                    verificationOtpAttempts: '',
                    resetOtpHash: '',
                    resetOtpExpiresAt: '',
                    resetOtpAttempts: '',
                },
            });
        }
    }
    console.log(`[migrate] Processed ${users.length} user account(s) (avatarColor + legacy OTP fields removed).`);
    // 4. Authors: backfill SEO slugs
    const authorsWithoutSlug = await Author.find({
        $or: [{ slug: { $exists: false } }, { slug: null }, { slug: '' }],
    });
    const usedAuthorSlugs = new Set((await Author.find({ slug: { $exists: true, $ne: '' } }).select('slug').lean()).map((a) => String(a.slug)));
    for (const author of authorsWithoutSlug) {
        const slug = await generateUniqueSlug(author.name, async (cand) => usedAuthorSlugs.has(cand));
        usedAuthorSlugs.add(slug);
        if (!isDryRun) {
            author.slug = slug;
            await author.save();
        }
    }
    console.log(`[migrate] Backfilled ${authorsWithoutSlug.length} author slug(s).`);
    // 5. Books: backfill slug, authorRef, genres[], publishingStatus, pricing defaults, and unset legacy singular genre
    const allAuthors = await Author.find({ isDeleted: { $ne: true } }).lean();
    const authorByLowerName = new Map(allAuthors.map((a) => [a.name.trim().toLowerCase(), a]));
    const rawBooks = await Book.collection.find({}).toArray();
    const usedBookSlugs = new Set(rawBooks.filter((b) => b.slug).map((b) => String(b.slug)));
    let updatedBooks = 0;
    for (const raw of rawBooks) {
        const setFields = {};
        const unsetFields = {};
        if (!raw.slug) {
            const slug = await generateUniqueSlug(String(raw.title || 'book'), async (cand) => usedBookSlugs.has(cand));
            usedBookSlugs.add(slug);
            setFields.slug = slug;
        }
        if (!raw.authorRef) {
            const matched = authorByLowerName.get(String(raw.author || '').trim().toLowerCase());
            if (matched) {
                setFields.authorRef = matched._id;
            }
        }
        const existingGenres = Array.isArray(raw.genres)
            ? raw.genres.map((g) => String(g || '').trim()).filter(Boolean)
            : [];
        const legacyGenre = typeof raw.genre === 'string' ? raw.genre.trim() : '';
        if (existingGenres.length === 0 && legacyGenre) {
            setFields.genres = [legacyGenre];
        }
        else if (!Array.isArray(raw.genres)) {
            setFields.genres = existingGenres;
        }
        if (Object.prototype.hasOwnProperty.call(raw, 'genre')) {
            unsetFields.genre = '';
        }
        if (!raw.publishingStatus || (raw.isPublished && raw.publishingStatus !== 'published')) {
            setFields.publishingStatus = raw.isPublished ? 'published' : 'draft';
        }
        if (raw.isFree === undefined || raw.priceMinor === undefined) {
            setFields.isFree = true;
            setFields.priceMinor = 0;
        }
        if (Object.keys(setFields).length > 0 || Object.keys(unsetFields).length > 0) {
            updatedBooks += 1;
            if (!isDryRun) {
                await Book.collection.updateOne({ _id: raw._id }, {
                    ...(Object.keys(setFields).length ? { $set: setFields } : {}),
                    ...(Object.keys(unsetFields).length ? { $unset: unsetFields } : {}),
                });
            }
        }
    }
    console.log(`[migrate] Books backfilled (legacy genre unset): ${updatedBooks} / ${rawBooks.length}`);
    if (!isDryRun)
        await getOrCreateSiteSettings();
    console.log('[migrate] Done.');
}
run()
    .catch((err) => {
    console.error('[migrate] Error:', err);
    process.exitCode = 1;
})
    .finally(async () => {
    await disconnectDB();
});
//# sourceMappingURL=migrateLegacyData.js.map
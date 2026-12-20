import { Author } from '../../models/Author.js';
export function parsePaging(query, defaultLimit = 10) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || defaultLimit)));
    const search = String(query.search || query.q || '').trim();
    return { page, limit, skip: (page - 1) * limit, search };
}
export async function listActiveAuthorOptions() {
    return Author.find({ isDeleted: { $ne: true } })
        .select('name slug designation userId showOnWebsite')
        .sort({ name: 1 })
        .lean();
}
//# sourceMappingURL=admin.utils.js.map
export const USER_LOCALES = ['en', 'hi'];
export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'];
export const CURRENCY_META = {
    INR: { symbol: '₹', name: 'Indian Rupee', decimals: 2 },
    USD: { symbol: '$', name: 'US Dollar', decimals: 2 },
    EUR: { symbol: '€', name: 'Euro', decimals: 2 },
    GBP: { symbol: '£', name: 'British Pound', decimals: 2 },
};
export const ENQUIRY_STATUSES = ['new', 'in-progress', 'contacted', 'closed'];
export const BOOK_GENRES = [
    'Fiction',
    'Literary',
    'Non-fiction',
    'Poetry',
    'Personal Growth',
    'Memoir',
    'Biography',
    'Academic',
    'Self-Help',
    'Romance',
    'Thriller',
    'Mystery',
    'Fantasy',
    'Sci-Fi',
    'History',
    'Philosophy',
    'Spirituality',
    'Essays',
    'Children',
    'Young Adult',
    'Business',
    'Other',
];
export const BOOK_PUBLISHING_STATUSES = [
    'draft',
    'submitted',
    'under_review',
    'changes_requested',
    'approved',
    'published',
    'rejected',
    'archived',
];
export const PHYSICAL_STORES = [
    'amazon',
    'flipkart',
    'barnes_noble',
    'notion_press',
    'other',
];
export const READING_SHELVES = ['want_to_read', 'currently_reading', 'finished'];
export const REVIEW_STATUSES = ['approved', 'pending', 'hidden'];
export const ORDER_PAYMENT_PROVIDERS = ['disabled', 'free', 'manual', 'razorpay', 'stripe'];
export const ORDER_PAYMENT_STATUSES = [
    'pending_payment',
    'reserved',
    'paid',
    'failed',
    'cancelled',
    'refunded',
];
export const REVENUE_CHANNELS = [
    'bookweave_pdf',
    'amazon',
    'flipkart',
    'direct_print',
    'other',
];
export const REVENUE_SOURCES = ['manual_admin', 'order_auto'];
export const REVENUE_STATUSES = ['accrued', 'included_in_payout', 'paid'];
export const PAYOUT_STATUSES = ['pending', 'processing', 'paid', 'cancelled'];
export const PAYOUT_METHODS = ['bank_transfer', 'upi', 'paypal', 'other'];
export const ADMIN_ROLES = ['super_admin', 'editor'];
export const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const ALLOWED_PDF_MIME_TYPES = new Set(['application/pdf']);
export const CLOUDINARY_FOLDERS = {
    BOOKS: 'bookweave/books',
    AUTHORS: 'bookweave/authors',
    SAMPLES: 'bookweave/samples',
    PRIVATE_EBOOKS: 'bookweave/private-ebooks',
};
export const COOKIE_NAMES = {
    USER_SESSION: 'bw_session',
    ADMIN_SESSION: 'bw_admin_session',
};
export const STATIC_ASSET_EXT_RE = /\.(?:js|mjs|cjs|css|map|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|eot|otf|json|xml|txt|pdf|webmanifest|wasm|html?)$/i;
export const DEFAULT_EXCHANGE_RATES = {
    USD: 0.012,
    EUR: 0.011,
    GBP: 0.0094,
};
//# sourceMappingURL=index.js.map
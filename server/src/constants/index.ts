export const USER_LOCALES = ['en', 'hi'] as const
export type Locale = (typeof USER_LOCALES)[number]

export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'] as const
export type Currency = (typeof CURRENCIES)[number]

export const CURRENCY_META: Record<Currency, { symbol: string; name: string; decimals: number }> = {
  INR: { symbol: '₹', name: 'Indian Rupee', decimals: 2 },
  USD: { symbol: '$', name: 'US Dollar', decimals: 2 },
  EUR: { symbol: '€', name: 'Euro', decimals: 2 },
  GBP: { symbol: '£', name: 'British Pound', decimals: 2 },
}

export const ENQUIRY_STATUSES = ['new', 'in-progress', 'contacted', 'closed'] as const
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number]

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
] as const

export const BOOK_PUBLISHING_STATUSES = [
  'draft',
  'submitted',
  'under_review',
  'changes_requested',
  'approved',
  'published',
  'rejected',
  'archived',
] as const
export type BookPublishingStatus = (typeof BOOK_PUBLISHING_STATUSES)[number]

export const PHYSICAL_STORES = [
  'amazon',
  'flipkart',
  'barnes_noble',
  'notion_press',
  'other',
] as const
export type PhysicalStore = (typeof PHYSICAL_STORES)[number]

export const READING_SHELVES = ['want_to_read', 'currently_reading', 'finished'] as const
export type ReadingShelf = (typeof READING_SHELVES)[number]

export const REVIEW_STATUSES = ['approved', 'pending', 'hidden'] as const
export type ReviewStatus = (typeof REVIEW_STATUSES)[number]

export const ORDER_PAYMENT_PROVIDERS = ['disabled', 'free', 'manual', 'razorpay', 'stripe'] as const
export type OrderPaymentProvider = (typeof ORDER_PAYMENT_PROVIDERS)[number]

export const ORDER_PAYMENT_STATUSES = [
  'pending_payment',
  'reserved',
  'paid',
  'failed',
  'cancelled',
  'refunded',
] as const
export type OrderPaymentStatus = (typeof ORDER_PAYMENT_STATUSES)[number]

export const REVENUE_CHANNELS = [
  'bookweave_pdf',
  'amazon',
  'flipkart',
  'direct_print',
  'other',
] as const
export type RevenueChannel = (typeof REVENUE_CHANNELS)[number]

export const REVENUE_SOURCES = ['manual_admin', 'order_auto'] as const
export type RevenueSource = (typeof REVENUE_SOURCES)[number]

export const REVENUE_STATUSES = ['accrued', 'included_in_payout', 'paid'] as const
export type RevenueStatus = (typeof REVENUE_STATUSES)[number]

export const PAYOUT_STATUSES = ['pending', 'processing', 'paid', 'cancelled'] as const
export type PayoutStatus = (typeof PAYOUT_STATUSES)[number]

export const PAYOUT_METHODS = ['bank_transfer', 'upi', 'paypal', 'other'] as const
export type PayoutMethod = (typeof PAYOUT_METHODS)[number]

export const ADMIN_ROLES = ['super_admin', 'editor'] as const
export type AdminRole = (typeof ADMIN_ROLES)[number]

export const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
export const ALLOWED_PDF_MIME_TYPES = new Set(['application/pdf'])

export const CLOUDINARY_FOLDERS = {
  BOOKS: 'bookweave/books',
  AUTHORS: 'bookweave/authors',
  SAMPLES: 'bookweave/samples',
  PRIVATE_EBOOKS: 'bookweave/private-ebooks',
} as const

export const COOKIE_NAMES = {
  USER_SESSION: 'bw_session',
  ADMIN_SESSION: 'bw_admin_session',
} as const

export const STATIC_ASSET_EXT_RE =
  /\.(?:js|mjs|cjs|css|map|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|eot|otf|json|xml|txt|pdf|webmanifest|wasm|html?)$/i

export const DEFAULT_EXCHANGE_RATES: Record<Exclude<Currency, 'INR'>, number> = {
  USD: 0.012,
  EUR: 0.011,
  GBP: 0.0094,
}

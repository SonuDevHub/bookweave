export type Currency = 'INR' | 'USD' | 'EUR' | 'GBP'
export type Locale = 'en' | 'hi'

export interface PhysicalLink {
  id?: string
  store: 'amazon' | 'flipkart' | 'barnes_noble' | 'notion_press' | 'other'
  label: string
  url: string
}

export interface BookDTO {
  id: string
  title: string
  subtitle: string
  slug: string
  author: string
  authorRef: string | null
  genres: string[]
  language: string
  description: string
  isbn: string
  pageCount: number
  publicationYear: number | null
  edition: string
  coverImage: { url: string }
  hasEbook: boolean
  hasSample: boolean
  samplePages: number
  allowDownload: boolean
  physicalLinks: PhysicalLink[]
  isFree: boolean
  baseCurrency: Currency
  priceMinor: number
  prices: Record<Currency, number>
  ratingAvg: number
  ratingCount: number
  ratingBreakdown: { 1: number; 2: number; 3: number; 4: number; 5: number }
  isPublished: boolean
  publishedAt: string | null
  metaTitle?: string
  metaDescription?: string
}

export interface AuthorDTO {
  id: string
  name: string
  slug: string
  designation: string
  bio: string
  profileImage: { url: string }
  isFeatured?: boolean
  websiteUrl?: string
  socialLinks?: { instagram?: string; twitter?: string; linkedin?: string }
  bookCount?: number
}

export interface UserDTO {
  id: string
  name: string
  email: string
  phone: string
  profileImage?: { url: string }
  avatarColor?: string
  isAuthor: boolean
  authorProfileId: string | null
  preferredLocale: Locale
  preferredCurrency: Currency
  emailVerified: boolean
  createdAt?: string
}

export interface ReviewDTO {
  id: string
  rating: number
  title: string
  body: string
  isVerifiedPurchase: boolean
  helpfulCount: number
  markedHelpful: boolean
  isMine: boolean
  authorName: string
  authorAvatarUrl?: string
  authorAvatarColor?: string
  createdAt: string
}

export interface PublicConfigDTO {
  siteUrl: string
  paymentMode: 'disabled' | 'razorpay' | 'stripe'
  allowNewAuthorSubmissions: boolean
  supportedLocales: string[]
  baseCurrency: Currency
  currencies: Record<Currency, { symbol: string; name: string; decimals: number }>
  exchangeRates: { USD: number; EUR: number; GBP: number }
  genres: string[]
  social: { instagram: string; whatsapp: string; threads: string; facebook: string }
}

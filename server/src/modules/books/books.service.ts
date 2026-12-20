import fsp from 'node:fs/promises'
import { z } from 'zod'
import { uploadImageBuffer } from '../../config/cloudinary.js'
import { storePrivatePdf, storePrivatePdfBuffer, deleteStoredPdf } from '../../config/storage.js'
import { inspectAndSlicePdf } from '../../utils/pdfTools.js'
import { BOOK_GENRES, CLOUDINARY_FOLDERS, CURRENCIES, type Currency } from '../../constants/index.js'
import { convertMinorFromINR, type ExchangeRates } from '../../utils/money.js'
import { isSafeHttpUrl } from '../../utils/security.js'

export const physicalLinkInputSchema = z.object({
  store: z.enum(['amazon', 'flipkart', 'barnes_noble', 'notion_press', 'other']).default('other'),
  label: z.string().trim().min(1).max(80),
  url: z
    .string()
    .trim()
    .max(500)
    .refine((val) => isSafeHttpUrl(val), 'Store link must start with https:// or http://'),
})

export function parseBoundedNumber(
  raw: unknown,
  fallback: number,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY
): number {
  if (raw === undefined || raw === null || raw === '' || raw === 'null' || raw === 'undefined') {
    return fallback
  }
  const n = Number(raw)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

export function parseJsonField<T>(raw: unknown, fallback: T): T {
  if (raw === undefined || raw === null || raw === '') return fallback
  if (typeof raw !== 'string') return raw as T
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function parseGenresInput(rawGenres: unknown, legacyGenre?: unknown): string[] {
  let list: unknown[] = []
  if (rawGenres !== undefined && rawGenres !== null && rawGenres !== '') {
    if (Array.isArray(rawGenres)) {
      list = rawGenres
    } else if (typeof rawGenres === 'string') {
      const trimmed = rawGenres.trim()
      if (trimmed.startsWith('[')) {
        const parsed = parseJsonField<unknown[]>(trimmed, [])
        list = Array.isArray(parsed) ? parsed : []
      } else {
        list = trimmed.split(',')
      }
    }
  } else if (legacyGenre !== undefined && legacyGenre !== null && legacyGenre !== '') {
    list = Array.isArray(legacyGenre) ? legacyGenre : String(legacyGenre).split(',')
  }

  const seen = new Set<string>()
  const out: string[] = []
  for (const item of list) {
    const clean = String(item || '').trim().slice(0, 80)
    if (!clean) continue
    const key = clean.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(clean)
    if (out.length >= 10) break
  }
  return out
}

export function mergeGenreOptions(dbGenres: unknown[]): string[] {
  const seen = new Map<string, string>()
  for (const g of BOOK_GENRES) {
    seen.set(g.toLowerCase(), g)
  }
  for (const raw of dbGenres) {
    const clean = String(raw || '').trim()
    if (!clean) continue
    const key = clean.toLowerCase()
    if (!seen.has(key)) seen.set(key, clean)
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b))
}

export function resolveBookPrices(
  book: {
    isFree?: boolean
    priceMinor: number
    currencyOverrides?: Map<string, number> | Record<string, number>
  },
  rates: ExchangeRates
): Record<Currency, number> {
  if (book.isFree || book.priceMinor <= 0) {
    return { INR: 0, USD: 0, EUR: 0, GBP: 0 }
  }

  const overridesObj =
    book.currencyOverrides instanceof Map
      ? Object.fromEntries(book.currencyOverrides.entries())
      : (book.currencyOverrides as Record<string, number> | undefined) || {}

  const result = {} as Record<Currency, number>
  for (const cur of CURRENCIES) {
    if (cur === 'INR') {
      result.INR = Math.round(book.priceMinor)
    } else if (typeof overridesObj[cur] === 'number' && overridesObj[cur] > 0) {
      result[cur] = Math.round(overridesObj[cur])
    } else {
      result[cur] = convertMinorFromINR(book.priceMinor, cur, rates)
    }
  }
  return result
}

/**
 * Safe public DTO serializer — NEVER exposes private PDF storage keys!
 */
export function serializePublicBook(book: any, rates: ExchangeRates) {
  const prices = resolveBookPrices(book, rates)
  return {
    id: String(book._id),
    title: book.title,
    subtitle: book.subtitle || '',
    slug: book.slug || String(book._id),
    author: book.author,
    authorRef: book.authorRef ? String(book.authorRef) : null,
    genres:
      Array.isArray(book.genres) && book.genres.length
        ? book.genres.map((g: unknown) => String(g || '').trim()).filter(Boolean)
        : book.genre
          ? [String(book.genre).trim()]
          : [],
    language: book.language || 'en',
    description: book.description,
    isbn: book.isbn || '',
    pageCount: book.pageCount || book.ebookFile?.pageCount || 0,
    publicationYear: book.publicationYear || null,
    edition: book.edition || '',
    coverImage: { url: book.coverImage?.url || '' },
    hasEbook: Boolean(book.ebookFile?.key),
    hasSample: Boolean(book.samplePdf?.key),
    samplePages: book.samplePdf?.previewPages || 0,
    allowDownload: Boolean(book.ebookFile?.allowDownload),
    physicalLinks: (book.physicalLinks || []).map((link: any) => ({
      id: link._id ? String(link._id) : undefined,
      store: link.store,
      label: link.label,
      url: link.url,
    })),
    isFree: Boolean(book.isFree || book.priceMinor === 0),
    baseCurrency: book.baseCurrency || 'INR',
    priceMinor: book.priceMinor || 0,
    prices,
    ratingAvg: Number((book.ratingAvg || 0).toFixed(2)),
    ratingCount: book.ratingCount || 0,
    ratingBreakdown: book.ratingBreakdown || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    isPublished: Boolean(book.isPublished),
    publishedAt: book.publishedAt || null,
    metaTitle: book.metaTitle || '',
    metaDescription: book.metaDescription || '',
  }
}

export async function processCoverUploadFromPath(filePath: string) {
  const buffer = await fsp.readFile(filePath)
  return uploadImageBuffer(buffer, CLOUDINARY_FOLDERS.BOOKS)
}

export async function processPdfUpload(
  file: Express.Multer.File,
  previewPages: number,
  existingEbook?: { storageProvider?: string; key?: string },
  existingSample?: { storageProvider?: string; key?: string }
) {
  const inspection = await inspectAndSlicePdf(file.path, previewPages)
  const ebookMeta = await storePrivatePdf(file.path, file.originalname, file.size, 'ebooks')

  let sampleMeta: {
    storageProvider: 'local_private' | 'cloudinary_private' | ''
    key: string
    sizeBytes: number
    previewPages: number
  } = { storageProvider: '', key: '', sizeBytes: 0, previewPages: 0 }

  if (inspection.sampleBuffer) {
    const storedSample = await storePrivatePdfBuffer(
      inspection.sampleBuffer,
      `sample-${file.originalname}`,
      'samples'
    )
    sampleMeta = {
      storageProvider: storedSample.storageProvider,
      key: storedSample.key,
      sizeBytes: storedSample.sizeBytes,
      previewPages: inspection.samplePageCount,
    }
  }

  // Delete previous private files only after new uploads succeeded
  if (existingEbook?.key) await deleteStoredPdf(existingEbook, 'ebooks')
  if (existingSample?.key) await deleteStoredPdf(existingSample, 'samples')

  return {
    ebookFile: {
      storageProvider: ebookMeta.storageProvider,
      key: ebookMeta.key,
      sizeBytes: ebookMeta.sizeBytes,
      originalName: ebookMeta.originalName,
      pageCount: inspection.pageCount,
      allowDownload: false,
    },
    samplePdf: sampleMeta,
    pageCount: inspection.pageCount,
  }
}

import crypto from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { z } from 'zod'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Load root .env first (Single-Domain Monolith), then fall back to server/.env
dotenv.config({ path: path.resolve(__dirname, '../../../.env') })
dotenv.config({ path: path.resolve(__dirname, '../../.env') })

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  FORCE_HTTPS: z
    .string()
    .optional()
    .transform((v) => v === 'true'),

  SITE_URL: z.string().url().default('https://thebookweave.com'),
  CLIENT_URL: z.string().optional().default(''),
  FRONTEND_URL: z.string().optional().default(''),

  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),

  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  ADMIN_JWT_SECRET: z.string().optional().default(''),
  JWT_ACCESS_EXPIRES_IN: z.string().default('7d'),
  ADMIN_JWT_EXPIRES_IN: z.string().default('24h'),

  ADMIN_EMAIL: z.string().optional().default(''),
  ADMIN_PASSWORD: z.string().optional().default(''),

  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().optional(),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  SMTP_FROM: z.string().optional().default(''),
  ENQUIRY_ADMIN_EMAIL: z.string().optional().default(''),

  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),

  PDF_STORAGE_PROVIDER: z.enum(['local_private', 'cloudinary_private']).default('local_private'),
  PRIVATE_STORAGE_DIR: z.string().default('./private-uploads'),
  MAX_PDF_UPLOAD_MB: z.coerce.number().positive().max(200).default(50),
  MAX_IMAGE_UPLOAD_MB: z.coerce.number().positive().max(20).default(5),

  PAYMENT_MODE: z.enum(['disabled', 'razorpay', 'stripe']).default('disabled'),
  RAZORPAY_KEY_ID: z.string().optional().default(''),
  RAZORPAY_KEY_SECRET: z.string().optional().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(''),
  STRIPE_SECRET_KEY: z.string().optional().default(''),
  STRIPE_WEBHOOK_SECRET: z.string().optional().default(''),
})

export type AppEnv = z.infer<typeof envSchema> & {
  resolvedAdminJwtSecret: string
  normalizedSiteUrl: string
  maxPdfBytes: number
  maxImageBytes: number
  resolvedPrivateStorageDir: string
  allowedOrigins: Set<string>
}

function parseOrigins(rawList: Array<string | undefined>, port: number, siteUrl: string): Set<string> {
  const configured = rawList
    .filter(Boolean)
    .flatMap((v) => String(v).split(','))
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean)

  return new Set([
    siteUrl,
    `http://localhost:${port}`,
    `http://127.0.0.1:${port}`,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
    ...configured,
  ])
}

let cachedEnv: AppEnv | null = null

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv

  const parsed = envSchema.safeParse(process.env)
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ')
    throw new Error(`Invalid environment configuration: ${details}`)
  }

  const data = parsed.data
  const normalizedSiteUrl = data.SITE_URL.replace(/\/+$/, '')

  // Derive a distinct secret for admin sessions if ADMIN_JWT_SECRET isn't explicitly set
  // so user cookies and admin cookies can never cross-verify even if JWT_SECRET is shared.
  const resolvedAdminJwtSecret =
    data.ADMIN_JWT_SECRET && data.ADMIN_JWT_SECRET.length >= 16
      ? data.ADMIN_JWT_SECRET
      : crypto.createHmac('sha256', data.JWT_SECRET).update('bookweave-admin-jwt-v2').digest('hex')

  const resolvedPrivateStorageDir = path.isAbsolute(data.PRIVATE_STORAGE_DIR)
    ? data.PRIVATE_STORAGE_DIR
    : path.resolve(process.cwd(), data.PRIVATE_STORAGE_DIR)

  cachedEnv = {
    ...data,
    normalizedSiteUrl,
    resolvedAdminJwtSecret,
    maxPdfBytes: Math.round(data.MAX_PDF_UPLOAD_MB * 1024 * 1024),
    maxImageBytes: Math.round(data.MAX_IMAGE_UPLOAD_MB * 1024 * 1024),
    resolvedPrivateStorageDir,
    allowedOrigins: parseOrigins([data.CLIENT_URL, data.FRONTEND_URL], data.PORT, normalizedSiteUrl),
  }

  return cachedEnv
}

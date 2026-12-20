import nodemailer from 'nodemailer'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getEnv } from './env.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const EMAIL_TEMPLATE_DIR = path.resolve(__dirname, '../templates/emails')

const templateCache = new Map<string, string>()

function escapeHtml(value: unknown = ''): string {
  return String(value ?? '').replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return map[char] ?? char
  })
}

export function isEmailConfigured(): boolean {
  const env = getEnv()
  return Boolean(env.SMTP_HOST && env.SMTP_PORT && env.SMTP_USER && env.SMTP_PASS && env.SMTP_FROM)
}

function createTransporter() {
  if (!isEmailConfigured()) return null
  const env = getEnv()
  const port = env.SMTP_PORT ?? 465

  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  })
}

export async function renderEmailTemplate(
  templateName: string,
  data: Record<string, unknown>
): Promise<string> {
  const isProd = getEnv().NODE_ENV === 'production'
  let template = isProd ? templateCache.get(templateName) : undefined

  if (!template) {
    const filePath = path.join(EMAIL_TEMPLATE_DIR, `${templateName}.html`)
    template = await fs.readFile(filePath, 'utf8')
    if (isProd) templateCache.set(templateName, template)
  }

  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    Object.prototype.hasOwnProperty.call(data, key) ? escapeHtml(data[key]) : ''
  )
}

export async function sendMailSafe(options: {
  to: string
  subject: string
  text: string
  html: string
}): Promise<boolean> {
  const transporter = createTransporter()
  if (!transporter) {
    console.warn(`[Mailer] SMTP not configured. Skipping email: "${options.subject}"`)
    return false
  }

  const env = getEnv()
  await transporter.sendMail({
    from: env.SMTP_FROM,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  })
  return true
}

export async function sendOtpEmail(
  to: string,
  otp: string,
  purpose: 'admin_reset' | 'user_reset' | 'email_verify'
): Promise<void> {
  const subjectMap = {
    admin_reset: 'BookWeave Admin Password Reset OTP',
    user_reset: 'Reset Your BookWeave Password',
    email_verify: 'Verify Your BookWeave Email',
  }
  const headingMap = {
    admin_reset: 'Admin Password Reset OTP',
    user_reset: 'Password Reset Code',
    email_verify: 'Verify Your Email Address',
  }
  const subtitleMap = {
    admin_reset: 'Use the code below to reset your BookWeave administrator password.',
    user_reset: 'Use the verification code below to choose a new password.',
    email_verify: 'Enter this 6-digit code to activate your BookWeave account.',
  }

  const html = await renderEmailTemplate('otpCode', {
    heading: headingMap[purpose],
    subtitle: subtitleMap[purpose],
    otp,
    expiresMinutes: 10,
    year: new Date().getFullYear(),
  })

  const sent = await sendMailSafe({
    to,
    subject: subjectMap[purpose],
    text: `${headingMap[purpose]}: ${otp}\n\nExpires in 10 minutes. Do not share this code.`,
    html,
  })

  if (!sent && purpose === 'admin_reset') {
    throw new Error('Email service is not configured')
  }
}

export async function sendNotificationEmail(options: {
  to: string
  subject: string
  greeting: string
  heading: string
  bodyParagraph: string
  highlightLabel?: string
  highlightValue?: string
  ctaLabel?: string
  ctaUrl?: string
}): Promise<boolean> {
  const html = await renderEmailTemplate('notification', {
    greeting: options.greeting,
    heading: options.heading,
    bodyParagraph: options.bodyParagraph,
    highlightLabel: options.highlightLabel || '',
    highlightValue: options.highlightValue || '',
    ctaLabel: options.ctaLabel || '',
    ctaUrl: options.ctaUrl || '',
    hasHighlight: options.highlightLabel && options.highlightValue ? 'block' : 'none',
    hasCta: options.ctaLabel && options.ctaUrl ? 'inline-block' : 'none',
    year: new Date().getFullYear(),
  })

  try {
    return await sendMailSafe({
      to: options.to,
      subject: options.subject,
      text: `${options.greeting}\n\n${options.heading}\n${options.bodyParagraph}\n${
        options.highlightLabel ? `\n${options.highlightLabel}: ${options.highlightValue}` : ''
      }${options.ctaUrl ? `\n\n${options.ctaLabel || 'Open'}: ${options.ctaUrl}` : ''}`,
      html,
    })
  } catch (err) {
    console.error('[Mailer] Notification failed:', (err as Error).message)
    return false
  }
}

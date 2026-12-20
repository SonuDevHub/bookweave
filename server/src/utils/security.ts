import crypto from 'node:crypto'

export function generateOtp(): string {
  return crypto.randomInt(100000, 1000000).toString()
}

export function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex')
}

export function verifyOtpHash(submittedOtp: string, storedHash: string): boolean {
  const submitted = Buffer.from(hashOtp(submittedOtp), 'hex')
  const stored = Buffer.from(storedHash, 'hex')
  if (submitted.length !== stored.length) return false
  return crypto.timingSafeEqual(submitted, stored)
}

export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

export function escapeCsvCell(value: unknown): string {
  const text = Array.isArray(value) ? value.join(', ') : String(value ?? '')
  // Mitigate spreadsheet formula injection (CSV Injection)
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${safe.replace(/"/g, '""')}"`
}

export function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (ch) => {
    const map: Record<string, string> = {
      '<': '&lt;',
      '>': '&gt;',
      '&': '&amp;',
      "'": '&apos;',
      '"': '&quot;',
    }
    return map[ch] ?? ch
  })
}

export function escapeHtmlAttr(value: string): string {
  return escapeXml(String(value ?? ''))
}

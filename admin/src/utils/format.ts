export function formatDateTime(value?: string | Date | null): string {
  if (!value) return 'NA'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return 'NA'
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })
  return `${dd}-${mm}-${yyyy} / ${time}`
}

export function formatShortDate(value?: string | Date | null): string {
  if (!value) return 'NA'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return 'NA'
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  return `${dd}-${mm}-${yyyy}`
}

export function generateRandomPassword(length = 12): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%'
  let out = ''
  const arr = new Uint32Array(length)
  crypto.getRandomValues(arr)
  for (let i = 0; i < length; i += 1) {
    out += chars[arr[i] % chars.length]
  }
  return out
}

export const AVATAR_FALLBACK_COLORS = [
  '#5e7f49', '#40899b', '#8b5e3c', '#6d597a', '#355070', '#a45a52', '#52796f', '#a67c2e',
]

export function deterministicColor(seed = ''): string {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0
  }
  return AVATAR_FALLBACK_COLORS[Math.abs(hash) % AVATAR_FALLBACK_COLORS.length]
}

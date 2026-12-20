export class AdminApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function adminApi<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData
  const res = await fetch(`/admin/api${path}`, {
    credentials: 'include',
    ...options,
    headers: {
      ...(isFormData || !options.body ? {} : { 'Content-Type': 'application/json' }),
      ...options.headers,
    },
  })

  const text = await res.text()
  let data: any = {}
  if (text) {
    try { data = JSON.parse(text) } catch { data = {} }
  }

  if (!res.ok || data.success === false) {
    throw new AdminApiError(res.status, data.message || `Request failed (${res.status})`)
  }
  return data as T
}

export function formatMoney(minor: number, currency = 'INR'): string {
  const value = Math.max(0, Number(minor || 0)) / 100
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value)
}

export function formatDate(value?: string | null): string {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

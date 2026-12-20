export class ApiError extends Error {
  status: number
  code: string
  constructor(status: number, message: string, code = 'ERROR') {
    super(message)
    this.status = status
    this.code = code
  }
}

export async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const isFormData = options.body instanceof FormData
  const response = await fetch(`/api${path}`, {
    credentials: 'include',
    ...options,
    headers: {
      ...(isFormData || !options.body ? {} : { 'Content-Type': 'application/json' }),
      ...options.headers,
    },
  })

  const text = await response.text()
  let data: any = {}
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = {}
    }
  }

  if (!response.ok || data.success === false) {
    throw new ApiError(
      response.status,
      data.message || `Request failed (${response.status})`,
      data.code || 'ERROR'
    )
  }

  return data as T
}

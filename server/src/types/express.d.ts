import type { AdminRole } from '../constants/index.js'

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string
        email: string
        name: string
        isAuthor: boolean
        authorProfileId: string | null
        tokenVersion: number
      }
      admin?: {
        id: string
        email: string
        name: string
        role: AdminRole
        roleId: string | null
        roleName: string
        isSuperAdmin: boolean
        permissions: Record<string, string[]>
        tokenVersion: number
      }
      validatedBody?: unknown
      validatedQuery?: unknown
      validatedParams?: unknown
    }
  }
}

export {}

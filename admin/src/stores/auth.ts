import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { adminApi } from '@/api/client'

export interface AdminUser {
  id: string
  name: string
  email: string
  mobilePrefix?: string
  mobile?: string
  profileImage?: { url: string }
  avatarColor?: string
  role: 'super_admin' | 'editor'
  roleId?: string | null
  roleName?: string
  isSuperAdmin?: boolean
  permissions?: Record<string, string[]>
  createdAt?: string | null
  lastLoginAt?: string | null
}

export const useAdminAuthStore = defineStore('adminAuth', () => {
  const admin = ref<AdminUser | null>(null)
  const initialized = ref(false)
  const isAuthenticated = computed(() => Boolean(admin.value))

  function can(moduleKey: string, action: string): boolean {
    if (!admin.value) return false
    if (admin.value.isSuperAdmin) return true
    const list = admin.value.permissions?.[moduleKey]
    return Array.isArray(list) && list.includes(action)
  }

  async function fetchMe() {
    try {
      const res = await adminApi<{ data: { admin: AdminUser } }>('/auth/me')
      admin.value = res.data.admin
    } catch {
      admin.value = null
    } finally {
      initialized.value = true
    }
  }

  async function login(email: string, password: string) {
    const res = await adminApi<{ data: { admin: AdminUser } }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    admin.value = res.data.admin
  }

  async function logout() {
    try {
      await adminApi('/auth/logout', { method: 'POST' })
    } finally {
      admin.value = null
    }
  }

  return { admin, initialized, isAuthenticated, can, fetchMe, login, logout }
})

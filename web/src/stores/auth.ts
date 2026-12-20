import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { apiRequest } from '@/api/client'
import type { AuthorDTO, UserDTO } from '@/types'
import { useWishlistStore } from './wishlist'
import { useAppStore } from './app'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<UserDTO | null>(null)
  const authorProfile = ref<AuthorDTO | null>(null)
  const initialized = ref(false)
  const loading = ref(false)

  const isAuthenticated = computed(() => Boolean(user.value))
  const isAuthor = computed(() => Boolean(user.value?.isAuthor))

  async function fetchMe() {
    loading.value = true
    try {
      const res = await apiRequest<{ data: { user: UserDTO; authorProfile: AuthorDTO | null } }>(
        '/auth/me'
      )
      user.value = res.data.user
      authorProfile.value = res.data.authorProfile
      const appStore = useAppStore()
      if (res.data.user.preferredCurrency) appStore.setCurrency(res.data.user.preferredCurrency)
      if (res.data.user.preferredLocale) appStore.setLocale(res.data.user.preferredLocale)
      await useWishlistStore().syncFromServer()
    } catch {
      user.value = null
      authorProfile.value = null
    } finally {
      loading.value = false
      initialized.value = true
    }
  }

  async function login(email: string, password: string) {
    const res = await apiRequest<{ data: { user: UserDTO } }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    user.value = res.data.user
    await useWishlistStore().mergeGuestWishlist()
    await fetchMe()
    return res
  }

  async function register(payload: {
    name: string
    email: string
    password: string
    phone?: string
  }) {
    const appStore = useAppStore()
    const res = await apiRequest<{ data: { user: UserDTO }; message: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        preferredLocale: appStore.locale,
        preferredCurrency: appStore.currency,
      }),
    })
    user.value = res.data.user
    await useWishlistStore().mergeGuestWishlist()
    return res
  }

  async function logout() {
    try {
      await apiRequest('/auth/logout', { method: 'POST' })
    } finally {
      user.value = null
      authorProfile.value = null
    }
  }

  return {
    user,
    authorProfile,
    initialized,
    loading,
    isAuthenticated,
    isAuthor,
    fetchMe,
    login,
    register,
    logout,
  }
})

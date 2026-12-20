import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { apiRequest } from '@/api/client'
import { useAuthStore } from './auth'

const GUEST_KEY = 'bw_guest_wishlist'

function loadGuestIds(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(GUEST_KEY) || '[]')
    return Array.isArray(raw) ? raw.map(String) : []
  } catch {
    return []
  }
}

export const useWishlistStore = defineStore('wishlist', () => {
  const ids = ref<string[]>(loadGuestIds())

  const count = computed(() => ids.value.length)

  function has(bookId: string): boolean {
    return ids.value.includes(bookId)
  }

  function persistGuest() {
    localStorage.setItem(GUEST_KEY, JSON.stringify(ids.value))
  }

  async function syncFromServer() {
    try {
      const res = await apiRequest<{ data: Array<{ book: { id: string } }> }>('/wishlist')
      ids.value = res.data.map((it) => it.book.id)
    } catch {
      // keep current state
    }
  }

  async function mergeGuestWishlist() {
    const guest = loadGuestIds()
    if (!guest.length) return syncFromServer()
    try {
      const res = await apiRequest<{ data: string[] }>('/wishlist/merge', {
        method: 'POST',
        body: JSON.stringify({ bookIds: guest }),
      })
      ids.value = res.data
      localStorage.removeItem(GUEST_KEY)
    } catch {
      // non-fatal
    }
  }

  async function toggle(bookId: string): Promise<boolean> {
    const auth = useAuthStore()
    const currentlySaved = has(bookId)

    if (!auth.isAuthenticated) {
      ids.value = currentlySaved
        ? ids.value.filter((x) => x !== bookId)
        : [...ids.value, bookId]
      persistGuest()
      return !currentlySaved
    }

    if (currentlySaved) {
      await apiRequest(`/wishlist/${bookId}`, { method: 'DELETE' })
      ids.value = ids.value.filter((x) => x !== bookId)
      return false
    } else {
      await apiRequest(`/wishlist/${bookId}`, { method: 'POST' })
      ids.value = [...ids.value, bookId]
      return true
    }
  }

  return { ids, count, has, toggle, syncFromServer, mergeGuestWishlist }
})

<template>
  <div>
    <section class="bw-page-head">
      <div class="bw-container">
        <p class="bw-eyebrow">Saved Titles</p>
        <h1>Your Wishlist</h1>
        <p class="bw-lead">
          {{ auth.isAuthenticated ? 'Synced safely to your BookWeave account.' : 'Saved on this device. Sign in to sync across devices.' }}
        </p>
      </div>
    </section>

    <section class="bw-section bw-section--compact">
      <div class="bw-container">
        <div v-if="loading" class="bw-wish-grid">
          <div v-for="n in 4" :key="n" class="bw-wish-skel" />
        </div>
        <div v-else-if="books.length" class="bw-wish-grid">
          <BookCard v-for="b in books" :key="b.id" :book="b" />
        </div>
        <div v-else class="bw-empty-box">
          <Heart :size="32" />
          <h2 class="bw-serif">Your wishlist is empty</h2>
          <p class="bw-muted">Tap the heart icon on any book to keep track of what you want to read next.</p>
          <BwButton to="/books" variant="primary">Explore Books</BwButton>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { Heart } from 'lucide-vue-next'
import { apiRequest } from '@/api/client'
import type { BookDTO } from '@/types'
import { useAuthStore } from '@/stores/auth'
import { useWishlistStore } from '@/stores/wishlist'
import BookCard from '@/components/BookCard.vue'
import BwButton from '@/components/ui/BwButton.vue'

const auth = useAuthStore()
const wishlist = useWishlistStore()
const books = ref<BookDTO[]>([])
const loading = ref(true)

async function load() {
  loading.value = true
  try {
    if (auth.isAuthenticated) {
      const res = await apiRequest<{ data: Array<{ book: BookDTO }> }>('/wishlist')
      books.value = res.data.map((x) => x.book)
    } else if (wishlist.ids.length) {
      const res = await apiRequest<{ data: BookDTO[] }>('/books?limit=48')
      books.value = res.data.filter((b) => wishlist.ids.includes(b.id))
    } else {
      books.value = []
    }
  } finally {
    loading.value = false
  }
}

watch(() => wishlist.ids.length, load)
onMounted(load)
</script>

<style scoped lang="scss">
.bw-wish-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 28px 24px;
}

.bw-wish-skel {
  aspect-ratio: 2 / 3;
  border-radius: 8px;
  background: var(--bw-surface-muted);
}

.bw-empty-box {
  padding: 56px 24px;
  text-align: center;
  border: 1px dashed var(--bw-border-strong);
  border-radius: var(--bw-radius-lg);
  background: var(--bw-cream-subtle);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: var(--bw-primary);

  h2 { font-size: 26px; }
  p { margin: 0 0 8px; max-width: 420px; }
}

@media (max-width: 960px) {
  .bw-wish-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

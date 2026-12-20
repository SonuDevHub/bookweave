<template>
  <div>
    <section class="bw-section bw-section--compact bw-author-hero-band">
      <div class="bw-container">
        <div v-if="loading" class="bw-skel-hero" />
        <div v-else-if="!author" class="bw-empty-box">
          <h2 class="bw-serif">Author not found</h2>
          <BwButton to="/authors" variant="primary">View Authors</BwButton>
        </div>
        <div v-else class="bw-author-hero">
          <BwAvatar :name="author.name" :src="author.profileImage?.url" size="xl" shape="rounded" class="bw-author-hero__avatar" />
          <div>
            <p class="bw-eyebrow">{{ author.designation || 'Published Author' }}</p>
            <h1>{{ author.name }}</h1>
            <p class="bw-author-hero__bio">{{ author.bio || 'Published author at BookWeave.' }}</p>
            <a
              v-if="author.websiteUrl"
              :href="author.websiteUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="bw-link-arrow"
              style="margin-top: 16px"
            >
              Author Website <ExternalLink :size="14" />
            </a>
          </div>
        </div>
      </div>
    </section>

    <section v-if="author" class="bw-section bw-section--compact">
      <div class="bw-container">
        <h2 class="bw-books-heading">Books by {{ author.name }}</h2>
        <div v-if="books.length" class="bw-author-books">
          <BookCard v-for="b in books" :key="b.id" :book="b" />
        </div>
        <div v-else class="bw-empty-box">
          <p class="bw-muted" style="margin: 0">No published books listed yet.</p>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ExternalLink } from 'lucide-vue-next'
import { apiRequest } from '@/api/client'
import type { AuthorDTO, BookDTO } from '@/types'
import BookCard from '@/components/BookCard.vue'
import BwAvatar from '@/components/ui/BwAvatar.vue'
import BwButton from '@/components/ui/BwButton.vue'

const route = useRoute()
const loading = ref(true)
const author = ref<AuthorDTO | null>(null)
const books = ref<BookDTO[]>([])

onMounted(async () => {
  try {
    const res = await apiRequest<{ data: { author: AuthorDTO; books: BookDTO[] } }>(
      `/authors/${encodeURIComponent(String(route.params.slug))}`
    )
    author.value = res.data.author
    books.value = res.data.books || []
    document.title = `${author.value.name} — BookWeave`
  } finally {
    loading.value = false
  }
})
</script>

<style scoped lang="scss">
.bw-author-hero-band {
  background: var(--bw-cream-subtle);
  border-bottom: 1px solid var(--bw-border);
}

.bw-author-hero {
  display: grid;
  grid-template-columns: 180px minmax(0, 1fr);
  gap: 36px;
  align-items: center;

  h1 {
    font-size: clamp(32px, 4vw, 46px);
  }
}

.bw-author-hero__avatar {
  width: 180px !important;
  height: 180px !important;
  font-size: 64px !important;
  border-radius: 2px !important;
  border: 1px solid var(--bw-border);
}

.bw-author-hero__bio {
  margin: 14px 0 0;
  max-width: 720px;
  font-size: 15.5px;
  line-height: 1.75;
  color: var(--bw-text);
  white-space: pre-line;
}

.bw-books-heading {
  font-size: 28px;
  margin-bottom: 24px;
}

.bw-author-books {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 24px;
}

.bw-skel-hero {
  height: 160px;
  border-radius: var(--bw-radius-lg);
  background: var(--bw-surface-muted);
}

.bw-empty-box {
  padding: 48px 24px;
  text-align: center;
  border: 1px dashed var(--bw-border-strong);
  border-radius: var(--bw-radius-lg);
  background: var(--bw-cream-subtle);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

@media (max-width: 720px) {
  .bw-author-hero {
    grid-template-columns: 1fr;
    gap: 20px;
  }
  .bw-author-hero__avatar {
    width: 120px !important;
    height: 120px !important;
    font-size: 44px !important;
  }
  .bw-author-books {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

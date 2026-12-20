<template>
  <div>
    <section class="bw-page-head">
      <div class="bw-container">
        <p class="bw-eyebrow bw-eyebrow--sage">{{ t('books.eyebrow') }}</p>
        <div class="bw-books-head-row">
          <div>
            <h1>{{ t('books.title') }}</h1>
            <p class="bw-lead">{{ t('books.subtitle') }}</p>
          </div>
          <span v-if="!loading && !error" class="bw-books-count bw-tabular">
            {{ total }} {{ total === 1 ? 'published title' : 'published titles' }}
          </span>
        </div>
      </div>
    </section>

    <section class="bw-section bw-section--compact">
      <div class="bw-container">
        <div class="bw-toolbar">
          <div class="bw-toolbar__search">
            <BwInput
              v-model="q"
              :placeholder="t('books.searchPlaceholder')"
              clearable
              size="md"
            >
              <template #prefix><Search :size="16" /></template>
            </BwInput>
          </div>

          <div class="bw-toolbar__filters">
            <div style="width: 155px">
              <BwSelect v-model="price" :options="priceOptions" />
            </div>
            <div style="width: 185px">
              <BwSelect v-model="sort" :options="sortOptions" />
            </div>
          </div>
        </div>

        <div class="bw-genre-chips bw-scroll-rail">
          <button
            type="button"
            class="bw-chip"
            :class="{ 'is-active': genre === 'all' }"
            @click="() => { genre = 'all'; page = 1 }"
          >
            {{ t('books.allGenres') }}
          </button>
          <button
            v-for="g in genres"
            :key="g"
            type="button"
            class="bw-chip"
            :class="{ 'is-active': genre === g }"
            @click="() => { genre = g; page = 1 }"
          >
            {{ g }}
          </button>
        </div>

        <p class="bw-muted bw-tabular bw-count-line">
          Showing {{ books.length }} of {{ total }} {{ total === 1 ? 'title' : 'titles' }}
        </p>

        <div v-if="loading" class="bw-catalogue-grid">
          <div v-for="n in 8" :key="n" class="bw-skel">
            <div class="bw-skel__cover bw-shimmer" />
            <div class="bw-skel__line bw-shimmer" style="width: 40%" />
            <div class="bw-skel__line bw-shimmer" style="width: 85%" />
          </div>
        </div>

        <div v-else-if="error" class="bw-error-box">
          <h3 class="bw-serif">Could not load catalogue</h3>
          <p class="bw-muted">{{ error }}</p>
          <BwButton variant="primary" @click="loadBooks">{{ t('common.retry') }}</BwButton>
        </div>

        <template v-else-if="books.length > 0">
          <div class="bw-catalogue-grid">
            <RevealBlock
              v-for="(book, idx) in books"
              :key="book.id"
              :delay="((idx % 4) + 1) as 1 | 2 | 3 | 4"
            >
              <BookCard :book="book" />
            </RevealBlock>
          </div>

          <div v-if="total > 12" class="bw-pager-wrap">
            <BwPagination :current-page="page" :page-size="12" :total="total" @change="(p) => (page = p)" />
          </div>
        </template>

        <div v-else class="bw-empty-box">
          <BookOpen :size="32" />
          <h3 class="bw-serif">{{ t('books.noBooks') }}</h3>
          <BwButton variant="neutral" @click="resetFilters">Reset filters</BwButton>
        </div>
      </div>
    </section>

    <section class="bw-section bw-section--cream bw-section--bordered bw-section--compact">
      <div class="bw-container bw-books-cta">
        <div>
          <h2 class="bw-books-cta__title">Have a book of your own?</h2>
          <p class="bw-muted" style="margin: 6px 0 0; font-size: 14px">
            Tell us about your manuscript and publishing goals.
          </p>
        </div>
        <BwButton to="/contact" variant="primary">Contact us</BwButton>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { BookOpen, Search } from 'lucide-vue-next'
import { apiRequest } from '@/api/client'
import type { BookDTO } from '@/types'
import BookCard from '@/components/BookCard.vue'
import RevealBlock from '@/components/RevealBlock.vue'
import BwInput from '@/components/ui/BwInput.vue'
import BwSelect from '@/components/ui/BwSelect.vue'
import BwButton from '@/components/ui/BwButton.vue'
import BwPagination from '@/components/ui/BwPagination.vue'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

const books = ref<BookDTO[]>([])
const genres = ref<string[]>([])
const loading = ref(true)
const error = ref('')
const total = ref(0)

const q = ref(String(route.query.q || ''))
const genre = ref(String(route.query.genre || 'all'))
const price = ref(String(route.query.price || 'all'))
const sort = ref(String(route.query.sort || 'newest'))
const page = ref(Math.max(1, Number(route.query.page || 1)))

let searchTimer: number | undefined

const priceOptions = computed(() => [
  { label: t('books.allPrices'), value: 'all' },
  { label: t('books.freeOnly'), value: 'free' },
  { label: t('books.paidOnly'), value: 'paid' },
])

const sortOptions = computed(() => [
  { label: t('books.sortNewest'), value: 'newest' },
  { label: t('books.sortRating'), value: 'rating' },
  { label: t('books.sortPriceLow'), value: 'price_asc' },
  { label: t('books.sortPriceHigh'), value: 'price_desc' },
  { label: 'Title A–Z', value: 'title' },
])

function resetFilters() {
  q.value = ''
  genre.value = 'all'
  price.value = 'all'
  page.value = 1
}

async function loadBooks() {
  loading.value = true
  error.value = ''
  try {
    const params = new URLSearchParams()
    if (q.value.trim()) params.set('q', q.value.trim())
    if (genre.value !== 'all') params.set('genre', genre.value)
    if (price.value !== 'all') params.set('price', price.value)
    params.set('sort', sort.value)
    params.set('page', String(page.value))
    params.set('limit', '12')

    const res = await apiRequest<{
      data: BookDTO[]
      meta: { total: number; genres: string[] }
    }>(`/books?${params.toString()}`)

    books.value = res.data || []
    total.value = res.meta?.total || 0
    if (res.meta?.genres?.length) genres.value = res.meta.genres
  } catch (err: any) {
    error.value = err?.message || 'Unable to load books.'
  } finally {
    loading.value = false
  }
}

function syncUrl() {
  router.replace({
    query: {
      ...(q.value.trim() ? { q: q.value.trim() } : {}),
      ...(genre.value !== 'all' ? { genre: genre.value } : {}),
      ...(price.value !== 'all' ? { price: price.value } : {}),
      ...(sort.value !== 'newest' ? { sort: sort.value } : {}),
      ...(page.value > 1 ? { page: String(page.value) } : {}),
    },
  })
}

watch(() => route.query.q, (val) => {
  const next = String(val || '')
  if (next !== q.value) q.value = next
})

watch([genre, price, sort, page], () => {
  syncUrl()
  loadBooks()
})

watch(q, () => {
  window.clearTimeout(searchTimer)
  searchTimer = window.setTimeout(() => {
    page.value = 1
    syncUrl()
    loadBooks()
  }, 300)
})

onMounted(loadBooks)
</script>

<style scoped lang="scss">
.bw-books-head-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.bw-books-count {
  font-size: 13.5px;
  color: var(--bw-muted);
  white-space: nowrap;
}

.bw-books-cta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
}

.bw-books-cta__title {
  font-size: clamp(22px, 2.5vw, 28px);
  font-weight: 400;
}

.bw-toolbar {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
}

.bw-toolbar__search {
  flex: 1;
  min-width: 240px;
  max-width: 460px;
}

.bw-toolbar__filters {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.bw-genre-chips {
  margin-top: 18px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.bw-chip {
  height: 36px;
  padding: 0 16px;
  flex-shrink: 0;
  border-radius: var(--bw-radius-pill);
  border: 1px solid var(--bw-border);
  background: #fff;
  color: var(--bw-ink);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 180ms var(--bw-ease);

  &:hover {
    border-color: var(--bw-primary);
    color: var(--bw-primary);
  }

  &.is-active {
    background: var(--bw-primary);
    border-color: var(--bw-primary);
    color: #fff;
    font-weight: 600;
  }
}

.bw-count-line {
  font-size: 13px;
  font-weight: 500;
  margin: 18px 0 24px;
}

.bw-catalogue-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 30px 24px;
}

.bw-skel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.bw-skel__cover {
  aspect-ratio: 2 / 3;
  border-radius: 6px;
  background: var(--bw-surface-muted);
}
.bw-skel__line {
  height: 14px;
  border-radius: 4px;
  background: var(--bw-surface-muted);
}

.bw-error-box,
.bw-empty-box {
  padding: 56px 24px;
  text-align: center;
  border: 1px dashed var(--bw-border-strong);
  border-radius: var(--bw-radius-lg);
  background: var(--bw-cream-subtle);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: var(--bw-primary);

  h3 { font-size: 24px; }
  p { margin: 0; }
}

.bw-pager-wrap {
  margin-top: 44px;
}

@media (max-width: 1024px) {
  .bw-catalogue-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .bw-toolbar__search {
    min-width: 100%;
    max-width: none;
  }

  .bw-toolbar__filters {
    width: 100%;

    > div {
      flex: 1 1 0;
      width: auto !important;
      min-width: 0;
    }
  }

  .bw-genre-chips {
    margin-inline: calc(var(--bw-gutter) * -1);
    padding-inline: var(--bw-gutter);
  }

  .bw-catalogue-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px 14px;
  }
}
</style>

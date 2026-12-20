<template>
  <div class="bw-book-page">
    <div class="bw-container bw-book-page__inner">
      <div v-if="loading" class="bw-detail-skel">
        <div class="bw-detail-skel__cover" />
        <div class="bw-detail-skel__lines">
          <div style="height: 22px; width: 25%" />
          <div style="height: 44px; width: 75%" />
          <div style="height: 18px; width: 45%" />
          <div style="height: 110px; width: 100%" />
        </div>
      </div>

      <div v-else-if="notFound || !book" class="bw-empty-box">
        <BookOpen :size="32" />
        <h2 class="bw-serif">Book not found</h2>
        <BwButton to="/books" variant="primary">Browse Catalogue</BwButton>
      </div>

      <template v-else>
        <nav class="bw-crumb" aria-label="Breadcrumb">
          <RouterLink to="/">Home</RouterLink>
          <span>/</span>
          <RouterLink to="/books">Books</RouterLink>
          <span>/</span>
          <span>{{ book.title }}</span>
        </nav>

        <div class="bw-detail">
          <div class="bw-detail__cover-col">
            <div class="bw-book-cover-frame bw-detail__cover">
              <img :src="book.coverImage?.url" :alt="`${book.title} cover`" />
            </div>

            <div class="bw-detail__meta-list">
              <div v-if="book.isbn"><span>ISBN</span><strong class="bw-tabular">{{ book.isbn }}</strong></div>
              <div v-if="book.pageCount > 0"><span>Pages</span><strong class="bw-tabular">{{ book.pageCount }}</strong></div>
              <div><span>Language</span><strong>{{ book.language.toUpperCase() }}</strong></div>
              <div v-if="book.publicationYear"><span>Year</span><strong class="bw-tabular">{{ book.publicationYear }}</strong></div>
              <div v-if="book.edition"><span>Edition</span><strong>{{ book.edition }}</strong></div>
            </div>

            <!-- Share Bar -->
            <div class="bw-share-box">
              <span class="bw-share-box__label"><Share2 :size="13" /> Share</span>
              <div class="bw-share-box__btns">
                <button type="button" class="bw-share-btn" @click="copyShareLink">Copy Link</button>
                <a :href="whatsappShareUrl" target="_blank" rel="noopener noreferrer" class="bw-share-btn">WhatsApp</a>
                <a :href="xShareUrl" target="_blank" rel="noopener noreferrer" class="bw-share-btn">X</a>
              </div>
            </div>
          </div>

          <div class="bw-detail__info">
            <div v-if="bookGenres.length" class="bw-detail__genres">
              <BwBadge v-for="g in bookGenres" :key="g" tone="teal">{{ g }}</BwBadge>
            </div>
            <h1>{{ book.title }}</h1>
            <p v-if="book.subtitle" class="bw-detail__subtitle bw-serif">{{ book.subtitle }}</p>

            <p class="bw-detail__author">
              by
              <RouterLink v-if="authorProfile?.slug" :to="`/authors/${authorProfile.slug}`">
                {{ book.author }}
              </RouterLink>
              <strong v-else>{{ book.author }}</strong>
            </p>

            <div class="bw-detail__rating-row">
              <div class="bw-stars">
                <Star
                  v-for="n in 5"
                  :key="n"
                  :size="16"
                  :fill="n <= Math.round(book.ratingAvg) ? '#c28e2b' : 'none'"
                  :color="n <= Math.round(book.ratingAvg) ? '#c28e2b' : '#c5c8c0'"
                />
              </div>
              <strong class="bw-tabular">{{ book.ratingAvg.toFixed(1) }}</strong>
              <span class="bw-muted" style="font-size: 13.5px">
                ({{ book.ratingCount }} {{ book.ratingCount === 1 ? 'review' : 'reviews' }})
              </span>
            </div>

            <div class="bw-detail__price-box">
              <span class="bw-detail__price bw-tabular">{{ priceLabel }}</span>
              <span class="bw-muted" style="font-size: 13.5px">
                {{ book.hasEbook ? 'Digital PDF Edition — read online across all devices' : 'Catalogue Edition' }}
              </span>
            </div>

            <div class="bw-detail__cta-row">
              <BwButton v-if="canReadFull" :to="`/read/${book.slug}`" variant="primary" size="lg">
                <BookOpen :size="16" /> {{ t('books.readOnline') }}
              </BwButton>
              <BwButton v-else-if="book.hasEbook" :to="`/checkout/${book.slug}`" variant="primary" size="lg">
                {{ book.isFree ? 'Add Free Edition to Library' : t('books.getEbook') }}
              </BwButton>
              <BwButton v-if="book.hasSample && !canReadFull" :to="`/read/${book.slug}?mode=sample`" variant="neutral" size="lg">
                {{ t('books.readSample') }} ({{ book.samplePages }}p)
              </BwButton>
              <BwButton variant="neutral" size="lg" @click="onWishlist">
                <Heart :size="16" :fill="saved ? '#b43c3c' : 'none'" :color="saved ? '#b43c3c' : 'currentColor'" />
                {{ saved ? t('books.inWishlist') : t('books.addToWishlist') }}
              </BwButton>
            </div>

            <div class="bw-detail__shelf">
              <Bookmark :size="15" class="bw-muted" />
              <div style="width: 220px">
                <BwSelect :model-value="shelf" :options="shelfOptions" placeholder="Add to reading list" size="sm" @change="onShelfChange" />
              </div>
            </div>

            <div v-if="book.physicalLinks?.length" class="bw-physical-box">
              <h3>{{ t('books.buyPhysical') }}</h3>
              <div class="bw-physical-links">
                <a
                  v-for="link in book.physicalLinks"
                  :key="link.url"
                  :href="link.url"
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  class="bw-store-btn"
                  @click="trackPhysicalClick(link.id)"
                >
                  <span>{{ link.label }}</span>
                  <ExternalLink :size="14" />
                </a>
              </div>
            </div>

            <div class="bw-detail__synopsis">
              <h2>About this book</h2>
              <p>{{ book.description }}</p>
            </div>

            <div v-if="authorProfile" class="bw-author-card">
              <BwAvatar :name="authorProfile.name" :src="authorProfile.profileImage?.url" size="lg" shape="rounded" />
              <div>
                <p class="bw-eyebrow" style="margin-bottom: 4px">About the Author</p>
                <RouterLink :to="`/authors/${authorProfile.slug}`">
                  <h3>{{ authorProfile.name }}</h3>
                </RouterLink>
                <p class="bw-muted" style="margin: 6px 0 0; font-size: 14.5px; line-height: 1.65">
                  {{ authorProfile.bio || authorProfile.designation }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- Reviews & Rating Breakdown -->
        <section class="bw-reviews">
          <div class="bw-reviews__head">
            <div>
              <h2>{{ t('books.reviews') }}</h2>
              <p class="bw-muted" style="margin: 4px 0 0; font-size: 14px">
                Verified Purchase badges are granted automatically to readers who own this edition.
              </p>
            </div>
            <BwButton variant="outline" @click="openReviewModal">
              {{ t('books.writeReview') }}
            </BwButton>
          </div>

          <div v-if="book.ratingCount > 0" class="bw-rating-summary">
            <div class="bw-rating-summary__score">
              <strong class="bw-tabular">{{ book.ratingAvg.toFixed(1) }}</strong>
              <div class="bw-stars">
                <Star v-for="n in 5" :key="n" :size="14" :fill="n <= Math.round(book.ratingAvg) ? '#c28e2b' : 'none'" :color="n <= Math.round(book.ratingAvg) ? '#c28e2b' : '#c5c8c0'" />
              </div>
              <span class="bw-muted" style="font-size: 12.5px">{{ book.ratingCount }} ratings</span>
            </div>
            <div class="bw-rating-bars">
              <div v-for="star in [5, 4, 3, 2, 1]" :key="star" class="bw-rating-bar">
                <span class="bw-tabular">{{ star }} ★</span>
                <div class="bw-rating-bar__track">
                  <div class="bw-rating-bar__fill" :style="{ width: `${ratingPercent(star)}%` }" />
                </div>
                <span class="bw-muted bw-tabular">{{ (book.ratingBreakdown as any)?.[star] || 0 }}</span>
              </div>
            </div>
          </div>

          <div v-if="reviews.length > 0" class="bw-reviews__list">
            <article v-for="rev in reviews" :key="rev.id" class="bw-review-item">
              <div class="bw-review-item__top">
                <div class="bw-review-item__who">
                  <BwAvatar :name="rev.authorName" :src="rev.authorAvatarUrl" :color="rev.authorAvatarColor" size="md" />
                  <div>
                    <div class="bw-review-item__author">
                      <strong>{{ rev.authorName }}</strong>
                      <BwBadge v-if="rev.isVerifiedPurchase" tone="success" size="sm">
                        <BadgeCheck :size="12" /> {{ t('books.verifiedPurchase') }}
                      </BwBadge>
                    </div>
                    <div class="bw-stars" style="margin-top: 3px">
                      <Star
                        v-for="n in 5"
                        :key="n"
                        :size="13"
                        :fill="n <= rev.rating ? '#c28e2b' : 'none'"
                        :color="n <= rev.rating ? '#c28e2b' : '#c5c8c0'"
                      />
                    </div>
                  </div>
                </div>
                <time class="bw-muted" style="font-size: 12.5px">
                  {{ new Date(rev.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }}
                </time>
              </div>
              <h4 v-if="rev.title" class="bw-review-item__title">{{ rev.title }}</h4>
              <p class="bw-review-item__body">{{ rev.body }}</p>
              <button type="button" class="bw-helpful-btn" :class="{ 'is-active': rev.markedHelpful }" @click="toggleHelpful(rev)">
                <ThumbsUp :size="13" /> Helpful ({{ rev.helpfulCount }})
              </button>
            </article>
          </div>
          <div v-else class="bw-empty-box" style="padding: 36px 20px">
            <p class="bw-muted" style="margin: 0">No reviews yet. Be the first reader to share your thoughts.</p>
          </div>
        </section>

        <section v-if="relatedBooks.length > 0" class="bw-related">
          <h2>More in {{ bookGenres[0] || 'this genre' }}</h2>
          <div class="bw-related-grid">
            <BookCard v-for="rb in relatedBooks" :key="rb.id" :book="rb" />
          </div>
        </section>

        <!-- Sticky Mobile Bottom CTA Bar -->
        <div v-if="book.hasEbook" class="bw-mobile-cta-bar">
          <div class="bw-mobile-cta-bar__price">
            <small>{{ book.isFree ? 'Free Edition' : 'Digital eBook' }}</small>
            <strong class="bw-tabular">{{ priceLabel }}</strong>
          </div>
          <BwButton v-if="canReadFull" :to="`/read/${book.slug}`" variant="primary" size="md">
            <BookOpen :size="15" /> {{ t('books.readOnline') }}
          </BwButton>
          <BwButton v-else :to="`/checkout/${book.slug}`" variant="primary" size="md">
            {{ book.isFree ? 'Read Free' : t('books.getEbook') }}
          </BwButton>
        </div>

        <BwModal v-model="reviewDialog" title="Write a Review" subtitle="Share an honest reflection for fellow readers." width="520px">
          <div class="bw-review-form">
            <div>
              <label class="bw-label">Your Rating</label>
              <div class="bw-star-picker">
                <button
                  v-for="n in 5"
                  :key="n"
                  type="button"
                  :aria-label="`${n} stars`"
                  @click="reviewForm.rating = n"
                >
                  <Star :size="24" :fill="n <= reviewForm.rating ? '#c28e2b' : 'none'" :color="n <= reviewForm.rating ? '#c28e2b' : '#c5c8c0'" />
                </button>
              </div>
            </div>
            <BwInput v-model="reviewForm.title" label="Headline (optional)" :maxlength="140" placeholder="A concise summary" />
            <BwInput v-model="reviewForm.body" type="textarea" :rows="5" label="Review" required :maxlength="3000" placeholder="Share what stood out to you..." />
          </div>
          <template #footer>
            <BwButton variant="neutral" @click="reviewDialog = false">Cancel</BwButton>
            <BwButton variant="primary" :loading="reviewSubmitting" @click="submitReview">Submit Review</BwButton>
          </template>
        </BwModal>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import {
  BadgeCheck,
  BookOpen,
  Bookmark,
  ExternalLink,
  Heart,
  Share2,
  Star,
  ThumbsUp,
} from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { apiRequest } from '@/api/client'
import type { AuthorDTO, BookDTO, ReviewDTO } from '@/types'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { useWishlistStore } from '@/stores/wishlist'
import BookCard from '@/components/BookCard.vue'
import BwButton from '@/components/ui/BwButton.vue'
import BwBadge from '@/components/ui/BwBadge.vue'
import BwAvatar from '@/components/ui/BwAvatar.vue'
import BwSelect from '@/components/ui/BwSelect.vue'
import BwInput from '@/components/ui/BwInput.vue'
import BwModal from '@/components/ui/BwModal.vue'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const auth = useAuthStore()
const wishlist = useWishlistStore()

const loading = ref(true)
const notFound = ref(false)
const book = ref<BookDTO | null>(null)
const authorProfile = ref<AuthorDTO | null>(null)
const relatedBooks = ref<BookDTO[]>([])
const reviews = ref<ReviewDTO[]>([])
const shelf = ref('')
const canReadFull = ref(false)

const reviewDialog = ref(false)
const reviewSubmitting = ref(false)
const reviewForm = ref({ rating: 5, title: '', body: '' })

const shelfOptions = [
  { label: 'Want to Read', value: 'want_to_read' },
  { label: 'Currently Reading', value: 'currently_reading' },
  { label: 'Finished', value: 'finished' },
]

const saved = computed(() => (book.value ? wishlist.has(book.value.id) : false))
const priceLabel = computed(() => (book.value ? appStore.formatBookPrice(book.value) : ''))
const bookGenres = computed(() => (Array.isArray(book.value?.genres) ? book.value!.genres.filter(Boolean) : []))

const shareUrl = computed(() => (typeof window !== 'undefined' ? window.location.href : `https://thebookweave.com/books/${book.value?.slug || ''}`))
const shareText = computed(() => (book.value ? `${book.value.title} by ${book.value.author} on BookWeave` : 'BookWeave'))
const whatsappShareUrl = computed(() => `https://wa.me/?text=${encodeURIComponent(`${shareText.value} — ${shareUrl.value}`)}`)
const xShareUrl = computed(() => `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText.value)}&url=${encodeURIComponent(shareUrl.value)}`)

function ratingPercent(star: number): number {
  if (!book.value || !book.value.ratingCount) return 0
  const count = Number((book.value.ratingBreakdown as any)?.[star] || 0)
  return Math.round((count / book.value.ratingCount) * 100)
}

async function copyShareLink() {
  try {
    await navigator.clipboard.writeText(shareUrl.value)
    ElMessage.success('Book link copied')
  } catch {
    ElMessage.info(shareUrl.value)
  }
}

function openReviewModal() {
  if (!auth.isAuthenticated) {
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  reviewDialog.value = true
}

async function loadPage() {
  loading.value = true
  notFound.value = false
  try {
    const slug = String(route.params.slug)
    const res = await apiRequest<{
      redirectSlug?: string
      data: { book: BookDTO; authorProfile: AuthorDTO | null; relatedBooks: BookDTO[] } | null
    }>(`/books/${encodeURIComponent(slug)}`)

    if (res.redirectSlug) {
      router.replace(`/books/${res.redirectSlug}`)
      return
    }
    if (!res.data) {
      notFound.value = true
      return
    }

    book.value = res.data.book
    authorProfile.value = res.data.authorProfile
    relatedBooks.value = res.data.relatedBooks || []
    document.title = `${book.value.title} by ${book.value.author} — BookWeave`

    const [revRes, readerMeta] = await Promise.all([
      apiRequest<{ data: ReviewDTO[] }>(`/books/${book.value.id}/reviews`),
      apiRequest<{ data: { access: { canReadFull: boolean } } }>(`/reader/${book.value.id}/meta`).catch(() => null),
    ])
    reviews.value = revRes.data || []
    canReadFull.value = Boolean(readerMeta?.data?.access?.canReadFull)
  } catch (err: any) {
    if (err?.status === 404) notFound.value = true
    else ElMessage.error(err?.message || 'Could not load book')
  } finally {
    loading.value = false
  }
}

async function onWishlist() {
  if (!book.value) return
  const added = await wishlist.toggle(book.value.id)
  ElMessage.success(added ? 'Saved to wishlist' : 'Removed from wishlist')
}

async function onShelfChange(nextShelf: string | number) {
  if (!book.value || !nextShelf) return
  if (!auth.isAuthenticated) {
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  await apiRequest(`/library/${book.value.id}/shelf`, {
    method: 'PUT',
    body: JSON.stringify({ shelf: String(nextShelf) }),
  })
  shelf.value = String(nextShelf)
  ElMessage.success('Reading list updated')
}

async function trackPhysicalClick(linkId?: string) {
  if (!book.value || !linkId) return
  apiRequest(`/books/${book.value.slug}/physical-click`, {
    method: 'POST',
    body: JSON.stringify({ linkId }),
  }).catch(() => {})
}

async function submitReview() {
  if (!book.value) return
  if (reviewForm.value.body.trim().length < 10) {
    ElMessage.warning('Please write at least 10 characters in your review.')
    return
  }
  reviewSubmitting.value = true
  try {
    const res = await apiRequest<{ message: string }>(`/books/${book.value.id}/reviews`, {
      method: 'POST',
      body: JSON.stringify(reviewForm.value),
    })
    ElMessage.success(res.message)
    reviewDialog.value = false
    reviewForm.value = { rating: 5, title: '', body: '' }
    await loadPage()
  } catch (err: any) {
    ElMessage.error(err?.message || 'Could not submit review')
  } finally {
    reviewSubmitting.value = false
  }
}

async function toggleHelpful(review: ReviewDTO) {
  if (!auth.isAuthenticated) {
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  const res = await apiRequest<{ data: { helpfulCount: number; markedHelpful: boolean } }>(
    `/reviews/${review.id}/helpful`,
    { method: 'POST' }
  )
  review.helpfulCount = res.data.helpfulCount
  review.markedHelpful = res.data.markedHelpful
}

watch(() => route.params.slug, loadPage)
onMounted(loadPage)
</script>

<style scoped lang="scss">
.bw-book-page { width: 100%; overflow-x: clip; }
.bw-book-page__inner { padding-block: 32px 76px; }

.bw-crumb {
  display: flex;
  gap: 8px;
  font-size: 13px;
  color: var(--bw-muted);
  margin-bottom: 28px;
  flex-wrap: wrap;
  a:hover { color: var(--bw-primary); }
}

.bw-detail {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: clamp(28px, 4.5vw, 56px);
  align-items: start;
}

.bw-detail__cover-col,
.bw-detail__info {
  width: 100%;
  min-width: 0;
}

.bw-detail__cover {
  box-shadow: var(--bw-shadow-book);
}

.bw-detail__meta-list {
  margin-top: 22px;
  border-top: 1px solid var(--bw-border);

  div {
    display: flex;
    justify-content: space-between;
    padding: 10px 0;
    border-bottom: 1px solid var(--bw-border);
    font-size: 13.5px;
  }
  span { color: var(--bw-muted); }
}

.bw-share-box {
  margin-top: 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.bw-share-box__label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--bw-muted);
}
.bw-share-box__btns {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.bw-share-btn {
  padding: 6px 12px;
  border: 1px solid var(--bw-border-strong);
  border-radius: 7px;
  background: #fff;
  color: var(--bw-ink);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 140ms ease;

  &:hover {
    border-color: var(--bw-primary);
    color: var(--bw-primary);
    background: var(--bw-primary-soft);
  }
}

.bw-detail__genres {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.bw-detail__info h1 {
  margin-top: 14px;
  font-size: clamp(32px, 4vw, 48px);
  line-height: 1.08;
}

.bw-detail__subtitle {
  margin: 10px 0 0;
  font-size: 21px;
  font-style: italic;
  color: var(--bw-muted);
}

.bw-detail__author {
  margin: 12px 0 0;
  font-size: 15.5px;
  color: var(--bw-muted);

  a, strong {
    color: var(--bw-primary);
    font-weight: 600;
  }
}

.bw-detail__rating-row {
  margin-top: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.bw-stars {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.bw-detail__price-box {
  margin-top: 22px;
  padding: 18px 22px;
  border-radius: var(--bw-radius);
  background: var(--bw-cream-subtle);
  border: 1px solid var(--bw-border);
  display: flex;
  align-items: baseline;
  gap: 14px;
  flex-wrap: wrap;
}

.bw-detail__price {
  font-size: 30px;
  font-weight: 700;
  color: var(--bw-ink);
}

.bw-detail__cta-row {
  margin-top: 22px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.bw-detail__shelf {
  margin-top: 16px;
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.bw-physical-box {
  margin-top: 28px;
  padding-top: 22px;
  border-top: 1px solid var(--bw-border);

  h3 {
    font-family: var(--bw-font-sans);
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--bw-muted);
    margin: 0 0 12px;
  }
}

.bw-physical-links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.bw-store-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border: 1px solid var(--bw-border-strong);
  border-radius: var(--bw-radius-sm);
  font-size: 13.5px;
  font-weight: 600;
  color: var(--bw-ink);
  box-shadow: var(--bw-shadow-xs);
  transition: all 150ms ease;

  &:hover {
    border-color: var(--bw-primary);
    background: var(--bw-primary-soft);
    color: var(--bw-primary-hover);
  }
}

.bw-detail__synopsis {
  margin-top: 32px;
  padding-top: 26px;
  border-top: 1px solid var(--bw-border);

  h2 { font-size: 25px; margin-bottom: 12px; }
  p {
    margin: 0;
    font-size: 15.5px;
    line-height: 1.8;
    white-space: pre-line;
    overflow-wrap: anywhere;
  }
}

.bw-author-card {
  margin-top: 32px;
  padding: 22px;
  border-radius: var(--bw-radius-lg);
  background: var(--bw-cream-subtle);
  border: 1px solid var(--bw-border);
  display: flex;
  gap: 18px;
  align-items: flex-start;

  > div { min-width: 0; flex: 1; }
  h3 { font-size: 21px; }
}

.bw-reviews {
  margin-top: 64px;
  padding-top: 40px;
  border-top: 1px solid var(--bw-border);
}

.bw-reviews__head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 24px;
  h2 { font-size: 30px; }
}

.bw-rating-summary {
  display: grid;
  grid-template-columns: 160px 1fr;
  gap: 28px;
  padding: 22px 24px;
  border-radius: var(--bw-radius-lg);
  background: var(--bw-cream-subtle);
  border: 1px solid var(--bw-border);
  margin-bottom: 24px;
}

.bw-rating-summary__score {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  strong { font-size: 40px; line-height: 1; color: var(--bw-ink); }
}

.bw-rating-bars {
  display: flex;
  flex-direction: column;
  gap: 8px;
  justify-content: center;
}

.bw-rating-bar {
  display: grid;
  grid-template-columns: 36px 1fr 28px;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}

.bw-rating-bar__track {
  height: 8px;
  border-radius: 99px;
  background: var(--bw-border);
  overflow: hidden;
}

.bw-rating-bar__fill {
  height: 100%;
  border-radius: 99px;
  background: #c28e2b;
  transition: width 320ms var(--bw-ease);
}

.bw-reviews__list {
  display: grid;
  gap: 16px;
}

.bw-review-item {
  padding: 20px 22px;
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius);
  background: #fff;
}

.bw-review-item__top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.bw-review-item__who {
  display: flex;
  align-items: center;
  gap: 12px;
}

.bw-review-item__author {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.bw-review-item__title {
  margin: 12px 0 4px;
  font-family: var(--bw-font-sans);
  font-weight: 700;
  font-size: 15px;
}

.bw-review-item__body {
  margin: 6px 0 12px;
  font-size: 14.5px;
  line-height: 1.7;
  color: var(--bw-text);
}

.bw-helpful-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border: 1px solid var(--bw-border);
  border-radius: 7px;
  background: #fff;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--bw-muted);
  cursor: pointer;

  &:hover,
  &.is-active {
    border-color: var(--bw-primary);
    color: var(--bw-primary);
    background: var(--bw-primary-soft);
  }
}

.bw-related {
  margin-top: 64px;
  h2 { font-size: 28px; margin-bottom: 24px; }
}

.bw-related-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 24px;
}

.bw-review-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.bw-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: var(--bw-ink);
  margin-bottom: 6px;
}

.bw-star-picker {
  display: flex;
  gap: 4px;

  button {
    border: 0;
    background: transparent;
    padding: 2px;
    cursor: pointer;
    transition: transform 120ms ease;

    &:hover { transform: scale(1.12); }
  }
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
  gap: 12px;
  color: var(--bw-primary);
}

.bw-detail-skel {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 48px;
}
.bw-detail-skel__cover {
  aspect-ratio: 2 / 3;
  border-radius: 8px;
  background: var(--bw-surface-muted);
}
.bw-detail-skel__lines {
  display: flex;
  flex-direction: column;
  gap: 16px;

  > div {
    border-radius: 6px;
    background: var(--bw-surface-muted);
  }
}

.bw-mobile-cta-bar {
  display: none;
}

@media (max-width: 900px) {
  .bw-detail,
  .bw-detail-skel {
    grid-template-columns: minmax(0, 1fr);
    gap: 28px;
  }
  .bw-detail__cover-col {
    width: 100%;
    max-width: 100%;
  }
  .bw-detail__cover {
    width: 100%;
    max-width: 260px;
    margin-inline: auto;
  }
  .bw-detail__shelf {
    display: flex;
    width: 100%;

    > div {
      width: auto !important;
      flex: 1;
      min-width: 0;
    }
  }
  .bw-related-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .bw-rating-summary { grid-template-columns: minmax(0, 1fr); }
}

@media (max-width: 640px) {
  .bw-book-page {
    padding-bottom: 84px;
  }

  .bw-mobile-cta-bar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 40;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
    background: rgba(255, 255, 255, 0.96);
    backdrop-filter: blur(8px);
    border-top: 1px solid var(--bw-border);
    box-shadow: 0 -6px 20px rgba(38, 51, 41, 0.08);
  }

  .bw-mobile-cta-bar__price {
    display: flex;
    flex-direction: column;
    line-height: 1.2;

    small {
      font-size: 10.5px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--bw-muted);
    }

    strong {
      font-size: 18px;
      color: var(--bw-ink);
    }
  }
}
</style>

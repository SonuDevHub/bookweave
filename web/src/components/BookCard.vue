<template>
  <article class="bw-book-card">
    <RouterLink :to="`/books/${book.slug}`" class="bw-book-card__link">
      <div class="bw-book-cover-frame bw-book-card__cover">
        <img
          v-if="book.coverImage?.url"
          :src="book.coverImage.url"
          :alt="`${book.title} by ${book.author}`"
          loading="lazy"
          decoding="async"
        />
        <div v-else class="bw-book-card__placeholder">
          <BookOpen :size="28" />
          <span class="bw-serif">{{ book.title }}</span>
        </div>

        <button
          type="button"
          class="bw-book-card__wish"
          :class="{ 'is-saved': saved }"
          :aria-label="saved ? 'Remove from wishlist' : 'Save to wishlist'"
          @click="onToggleWishlist"
        >
          <Heart :size="15" :fill="saved ? 'currentColor' : 'none'" />
        </button>

        <div class="bw-book-card__badges">
          <span v-if="book.hasEbook" class="bw-book-card__chip">eBook</span>
          <span v-if="book.isFree" class="bw-book-card__chip is-free">Free</span>
        </div>
      </div>

      <div class="bw-book-card__meta">
        <p class="bw-book-card__genre" :title="bookGenres.join(', ')">
          <span>{{ bookGenres[0] || 'General' }}</span>
          <span v-if="bookGenres.length > 1" class="bw-book-card__genre-more">+{{ bookGenres.length - 1 }}</span>
        </p>
        <h3 class="bw-book-card__title">{{ book.title }}</h3>
        <p class="bw-book-card__author">{{ book.author }}</p>

        <div class="bw-book-card__foot">
          <span class="bw-book-card__price bw-tabular" :class="{ 'is-free': book.isFree }">
            {{ priceLabel }}
          </span>
          <span v-if="book.ratingCount > 0" class="bw-book-card__rating bw-tabular">
            <Star :size="13" fill="#c28e2b" color="#c28e2b" />
            <strong>{{ book.ratingAvg.toFixed(1) }}</strong>
            <small>({{ book.ratingCount }})</small>
          </span>
        </div>
      </div>
    </RouterLink>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { BookOpen, Heart, Star } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import type { BookDTO } from '@/types'
import { useAppStore } from '@/stores/app'
import { useWishlistStore } from '@/stores/wishlist'

const props = defineProps<{ book: BookDTO }>()
const appStore = useAppStore()
const wishlist = useWishlistStore()

const saved = computed(() => wishlist.has(props.book.id))
const priceLabel = computed(() => appStore.formatBookPrice(props.book))
const bookGenres = computed(() => (Array.isArray(props.book.genres) ? props.book.genres.filter(Boolean) : []))

async function onToggleWishlist(e: Event) {
  e.preventDefault()
  e.stopPropagation()
  try {
    const added = await wishlist.toggle(props.book.id)
    ElMessage.success(added ? 'Saved to wishlist' : 'Removed from wishlist')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Unable to update wishlist')
  }
}
</script>

<style scoped lang="scss">
.bw-book-card {
  min-width: 0;
  height: 100%;
}

.bw-book-card__link {
  display: flex;
  flex-direction: column;
  height: 100%;
}

@media (hover: hover) {
  .bw-book-card__link:hover .bw-book-cover-frame {
    transform: translateY(-5px);
    box-shadow: var(--bw-shadow-book);
  }

  .bw-book-card__link:hover .bw-book-cover-frame img {
    transform: scale(1.03);
  }
}

.bw-book-card__link:active .bw-book-cover-frame {
  transform: scale(0.985);
}

.bw-book-card__placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 20px;
  text-align: center;
  color: var(--bw-primary);
}

.bw-book-card__wish {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid rgba(38, 51, 41, 0.1);
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(4px);
  color: var(--bw-muted);
  display: grid;
  place-items: center;
  cursor: pointer;
  box-shadow: var(--bw-shadow-xs);
  transition: transform 180ms var(--bw-ease), color 180ms var(--bw-ease), background 180ms ease;

  &:hover {
    transform: scale(1.08);
    color: var(--bw-danger);
    background: #fff;
  }

  &:active {
    transform: scale(0.92);
  }

  &.is-saved {
    color: var(--bw-danger);
  }

  @media (max-width: 640px) {
    width: 38px;
    height: 38px;
  }
}

.bw-book-card__badges {
  position: absolute;
  left: 10px;
  bottom: 10px;
  display: flex;
  gap: 5px;
}

.bw-book-card__chip {
  padding: 3px 8px;
  border-radius: 5px;
  background: rgba(38, 51, 41, 0.88);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;

  &.is-free {
    background: var(--bw-primary);
  }
}

.bw-book-card__meta {
  padding-top: 14px;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.bw-book-card__genre {
  margin: 0;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--bw-secondary);
}

.bw-book-card__genre-more {
  flex-shrink: 0;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0;
  color: var(--bw-muted);
  background: var(--bw-cream-subtle);
  border: 1px solid var(--bw-border);
}

.bw-book-card__title {
  margin: 5px 0 0;
  font-family: var(--bw-font-serif);
  font-size: 17px;
  font-weight: 400;
  line-height: 1.28;
  color: var(--bw-ink);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  transition: color 180ms ease;
}

@media (max-width: 640px) {
  .bw-book-card__title {
    font-size: 15.5px;
  }
}

.bw-book-card__link:hover .bw-book-card__title {
  color: var(--bw-primary);
}

.bw-book-card__author {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--bw-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bw-book-card__foot {
  margin-top: auto;
  padding-top: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.bw-book-card__price {
  font-size: 14.5px;
  font-weight: 700;
  color: var(--bw-ink);

  &.is-free {
    color: var(--bw-primary);
  }
}

.bw-book-card__rating {
  display: inline-flex;
  align-items: center;
  gap: 3.5px;
  font-size: 12.5px;
  color: var(--bw-ink);

  small {
    color: var(--bw-muted);
    font-weight: 400;
  }
}
</style>

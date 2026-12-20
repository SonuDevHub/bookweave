<template>
  <div>
    <section class="bw-page-head">
      <div class="bw-container">
        <p class="bw-eyebrow">Our Authors</p>
        <h1>Voices behind every page.</h1>
        <p class="bw-lead">Discover the writers, poets, and thinkers publishing their work with BookWeave.</p>
      </div>
    </section>

    <section class="bw-section bw-section--compact">
      <div class="bw-container">
        <div v-if="loading" class="bw-authors-list">
          <div v-for="n in 4" :key="n" class="bw-author-skel" />
        </div>
        <div v-else-if="authors.length" class="bw-authors-list">
          <RouterLink
            v-for="author in authors"
            :key="author.id"
            :to="`/authors/${author.slug}`"
            class="bw-author-card"
          >
            <div class="bw-author-card__img">
              <img v-if="author.profileImage?.url" :src="author.profileImage.url" :alt="author.name" loading="lazy" />
              <span v-else class="bw-serif">{{ author.name.charAt(0).toUpperCase() }}</span>
            </div>
            <h3>{{ author.name }}</h3>
            <p class="bw-author-card__role">{{ author.designation || 'Published Author' }}</p>
            <p class="bw-author-card__books bw-tabular">{{ author.bookCount || 0 }} published title(s)</p>
          </RouterLink>
        </div>
        <div v-else class="bw-empty-box">
          <p class="bw-muted" style="margin: 0">Author profiles will appear here soon.</p>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { apiRequest } from '@/api/client'
import type { AuthorDTO } from '@/types'

const authors = ref<AuthorDTO[]>([])
const loading = ref(true)

onMounted(async () => {
  try {
    const res = await apiRequest<{ data: AuthorDTO[] }>('/authors')
    authors.value = res.data || []
  } finally {
    loading.value = false
  }
})
</script>

<style scoped lang="scss">
.bw-authors-list {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 28px 24px;
}

.bw-author-skel {
  aspect-ratio: 4 / 5;
  border-radius: var(--bw-radius-lg);
  background: var(--bw-surface-muted);
}

.bw-author-card {
  display: block;

  h3 {
    margin: 14px 0 3px;
    font-size: 20px;
    transition: color 150ms ease;
  }

  &:hover h3 { color: var(--bw-primary); }
  &:hover .bw-author-card__img img { transform: scale(1.04); }
}

.bw-author-card__img {
  aspect-ratio: 4 / 4.4;
  border-radius: var(--bw-radius-lg);
  overflow: hidden;
  border: 1px solid var(--bw-border);
  background: var(--bw-cream);
  box-shadow: var(--bw-shadow-xs);
  display: grid;
  place-items: center;
  font-size: 52px;
  color: var(--bw-primary);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 320ms var(--bw-ease);
  }
}

.bw-author-card__role {
  margin: 0;
  font-size: 13.5px;
  color: var(--bw-muted);
}

.bw-author-card__books {
  margin: 6px 0 0;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--bw-primary);
}

.bw-empty-box {
  padding: 56px 24px;
  text-align: center;
  border: 1px dashed var(--bw-border-strong);
  border-radius: var(--bw-radius-lg);
  background: var(--bw-cream-subtle);
}

@media (max-width: 960px) {
  .bw-authors-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

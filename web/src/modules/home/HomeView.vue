<template>
  <div class="bw-home">
    <!-- Full-bleed Hero -->
    <section class="bw-hero">
      <div class="bw-container bw-hero__grid">
        <div class="bw-hero__copy">
          <p class="bw-eyebrow">{{ t('home.eyebrow') }}</p>
          <h1>{{ t('home.title') }}</h1>
          <p class="bw-hero__lead">{{ t('home.subtitle') }}</p>

          <div class="bw-hero__actions">
            <BwButton to="/contact" variant="primary" size="lg">
              {{ t('home.ctaPrimary') }}
              <ArrowRight :size="16" />
            </BwButton>
            <BwButton to="/books" variant="neutral" size="lg">
              {{ t('home.ctaSecondary') }}
            </BwButton>
          </div>

          <div class="bw-hero__assurances">
            <span><Feather :size="15" /> Guided 3-step publishing</span>
            <span><BookOpen :size="15" /> Built-in online reader</span>
            <span><ShieldCheck :size="15" /> Transparent royalty ledger</span>
          </div>
        </div>

        <div class="bw-hero__visual">
          <div class="bw-hero__image-frame">
            <img
              src="https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=1100&q=85"
              alt="Open books stacked warmly in a quiet reading room"
              fetchpriority="high"
            />
          </div>
          <p class="bw-hero__caption bw-serif">
            “Every enduring book starts with an author who was given clarity, care, and respect.”
          </p>
        </div>
      </div>
    </section>

    <!-- Published Books -->
    <section class="bw-section">
      <div class="bw-container">
        <RevealBlock>
          <div class="bw-section-head">
            <div>
              <p class="bw-eyebrow">{{ t('home.booksEyebrow') }}</p>
              <h2 class="bw-section-title">{{ t('home.booksTitle') }}</h2>
            </div>
            <RouterLink to="/books" class="bw-link-arrow">
              {{ t('home.viewAllBooks') }}
              <ArrowRight :size="15" />
            </RouterLink>
          </div>
        </RevealBlock>

        <div v-if="loadingBooks" class="bw-books-skeleton">
          <div v-for="n in 4" :key="n" class="bw-skel-card">
            <div class="bw-skel-cover" />
            <div class="bw-skel-line" style="width: 45%" />
            <div class="bw-skel-line" style="width: 82%" />
          </div>
        </div>

        <div v-else-if="books.length > 0" class="bw-books-grid">
          <BookCard v-for="book in books" :key="book.id" :book="book" />
        </div>

        <div v-else class="bw-empty-panel">
          <BookOpen :size="32" />
          <h3 class="bw-serif">First titles arriving soon</h3>
          <p class="bw-muted">Our editorial desk is reviewing new submissions. Ready to publish yours?</p>
          <BwButton to="/contact" variant="primary">Submit your book</BwButton>
        </div>
      </div>
    </section>

    <!-- Editorial Services -->
    <section class="bw-section bw-section--cream bw-section--bordered">
      <div class="bw-container">
        <RevealBlock>
          <div class="bw-section-head">
            <div>
              <p class="bw-eyebrow">{{ t('home.servicesEyebrow') }}</p>
              <h2 class="bw-section-title">{{ t('home.servicesTitle') }}</h2>
            </div>
            <RouterLink to="/services" class="bw-link-arrow">
              Explore services <ArrowRight :size="15" />
            </RouterLink>
          </div>
        </RevealBlock>

        <div class="bw-services-grid">
          <RevealBlock
            v-for="(item, idx) in services"
            :key="item.number"
            :delay="((idx % 3) + 1) as 1 | 2 | 3"
          >
            <article class="bw-service-card">
              <div class="bw-service-card__top">
                <span class="bw-serif bw-service-card__num">{{ item.number }}</span>
                <span class="bw-service-card__icon">
                  <component :is="item.icon" :size="18" />
                </span>
              </div>
              <h3>{{ item.title }}</h3>
              <p>{{ item.desc }}</p>
              <RouterLink to="/services" class="bw-link-arrow">
                Learn more <ArrowRight :size="14" />
              </RouterLink>
            </article>
          </RevealBlock>
        </div>
      </div>
    </section>

    <!-- Four-Step Publishing Journey -->
    <section class="bw-section">
      <div class="bw-container">
        <RevealBlock>
          <div class="bw-center-head">
            <p class="bw-eyebrow">{{ t('home.journeyEyebrow') }}</p>
            <h2 class="bw-section-title">{{ t('home.journeyTitle') }}</h2>
          </div>
        </RevealBlock>

        <div class="bw-steps-grid">
          <div v-for="step in steps" :key="step.num" class="bw-step-item">
            <span class="bw-step-item__num bw-tabular">{{ step.num }}</span>
            <h3>{{ step.title }}</h3>
            <p>{{ step.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Full-bleed Royalty Transparency Band -->
    <section class="bw-revenue-band">
      <div class="bw-container bw-revenue-band__inner">
        <div class="bw-revenue-band__copy">
          <p class="bw-eyebrow" style="color: rgba(247, 238, 220, 0.85)">Author Studio</p>
          <h2 class="bw-revenue-band__title">{{ t('home.revenueTitle') }}</h2>
          <p class="bw-revenue-band__desc">{{ t('home.revenueDesc') }}</p>
        </div>
        <div class="bw-revenue-band__actions">
          <BwButton to="/contact" variant="neutral" size="lg" class="bw-btn-cream">
            Publish a Book
          </BwButton>
          <BwButton to="/login" variant="ghost" size="lg" class="bw-btn-outline-light">
            Author Sign In
          </BwButton>
        </div>
      </div>
    </section>

    <!-- Featured Authors -->
    <section v-if="authors.length > 0" class="bw-section bw-section--subtle bw-section--bordered">
      <div class="bw-container">
        <RevealBlock>
          <div class="bw-section-head">
            <div>
              <p class="bw-eyebrow">{{ t('home.authorsEyebrow') }}</p>
              <h2 class="bw-section-title">{{ t('home.authorsTitle') }}</h2>
            </div>
            <RouterLink to="/authors" class="bw-link-arrow">
              View all authors <ArrowRight :size="15" />
            </RouterLink>
          </div>
        </RevealBlock>

        <div class="bw-authors-grid">
          <RouterLink
            v-for="author in authors"
            :key="author.id"
            :to="`/authors/${author.slug}`"
            class="bw-author-tile"
          >
            <div class="bw-author-tile__img">
              <img
                v-if="author.profileImage?.url"
                :src="author.profileImage.url"
                :alt="author.name"
                loading="lazy"
              />
              <span v-else class="bw-serif">{{ author.name.charAt(0).toUpperCase() }}</span>
            </div>
            <h3>{{ author.name }}</h3>
            <p>{{ author.designation || 'Published Author' }}</p>
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section class="bw-section">
      <div class="bw-container bw-faq-layout">
        <div>
          <p class="bw-eyebrow">{{ t('home.faqEyebrow') }}</p>
          <h2 class="bw-section-title">{{ t('home.faqTitle') }}</h2>
          <p class="bw-muted" style="margin: 14px 0 0; font-size: 15px; line-height: 1.65">
            Still have a question about editing, ISBNs, digital distribution, or royalties?
          </p>
          <RouterLink to="/contact" class="bw-link-arrow" style="margin-top: 16px">
            Send an enquiry <ArrowRight :size="14" />
          </RouterLink>
        </div>

        <div class="bw-faq-list">
          <div
            v-for="(faq, i) in faqs"
            :key="faq.q"
            class="bw-faq-item"
            :class="{ 'is-open': openFaq === i }"
          >
            <button type="button" class="bw-faq-item__q" :aria-expanded="openFaq === i" @click="openFaq = openFaq === i ? -1 : i">
              <span>{{ faq.q }}</span>
              <ChevronDown :size="17" class="bw-faq-item__chev" />
            </button>
            <div v-if="openFaq === i" class="bw-faq-item__a">
              <p>{{ faq.a }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowRight, BookOpen, ChevronDown, Feather, FileEdit, Layers, LineChart, ShieldCheck } from 'lucide-vue-next'
import { apiRequest } from '@/api/client'
import type { AuthorDTO, BookDTO } from '@/types'
import BookCard from '@/components/BookCard.vue'
import RevealBlock from '@/components/RevealBlock.vue'
import BwButton from '@/components/ui/BwButton.vue'

const { t } = useI18n()
const books = ref<BookDTO[]>([])
const authors = ref<AuthorDTO[]>([])
const loadingBooks = ref(true)
const openFaq = ref(0)

const services = [
  {
    number: '01',
    title: 'Manuscript Editing & Proofreading',
    desc: 'Refine language, pacing, and clarity while preserving your original voice.',
    icon: FileEdit,
  },
  {
    number: '02',
    title: 'Cover & Interior Design',
    desc: 'Thoughtful book covers and clean typography built for print and digital reading.',
    icon: Layers,
  },
  {
    number: '03',
    title: 'ISBN & Publishing Support',
    desc: 'Simple step-by-step guidance from finished manuscript to live catalogue listing.',
    icon: BookOpen,
  },
  {
    number: '04',
    title: 'Distribution & Royalties',
    desc: 'Sell digital editions on BookWeave, link Amazon or Flipkart copies, and track earnings.',
    icon: LineChart,
  },
]

const steps = [
  { num: '01', title: 'Submit publishing enquiry', desc: 'Share your author details, book summary, and publishing goals with our desk.' },
  { num: '02', title: 'Editorial call & onboarding', desc: 'Our team contacts you personally, creates your author account, and sets up your book.' },
  { num: '03', title: 'Review & publish live', desc: 'We finalize editing, cover, pricing, and publish your edition to BookWeave.' },
  { num: '04', title: 'Track sales & royalties', desc: 'Sign in to Author Studio to view monthly revenue updates and payouts.' },
]

const faqs = [
  {
    q: 'How do I get an account and publish my book?',
    a: 'Submit your details and book information through our publication enquiry form. Our team will review it, contact you personally, and create your author account and book listing.',
  },
  {
    q: 'How do readers read books on BookWeave?',
    a: 'Readers can preview sample pages directly and read free or purchased PDF editions in our built-in online reader across phone, tablet, and desktop.',
  },
  {
    q: 'Can I also link my Amazon or Flipkart paperback?',
    a: 'Yes. Every book page supports external bookstore links so readers can choose between reading digitally here or buying the physical edition.',
  },
  {
    q: 'How are author royalties updated?',
    a: 'Our admin team logs monthly sales across BookWeave digital editions and external print channels directly into your Author Studio revenue ledger.',
  },
]

onMounted(async () => {
  try {
    const [bRes, aRes] = await Promise.all([
      apiRequest<{ data: BookDTO[] }>('/books?limit=8&sort=newest'),
      apiRequest<{ data: AuthorDTO[] }>('/authors'),
    ])
    books.value = bRes.data || []
    authors.value = (aRes.data || []).slice(0, 4)
  } finally {
    loadingBooks.value = false
  }
})
</script>

<style scoped lang="scss">
.bw-home {
  width: 100%;
}

.bw-hero {
  width: 100%;
  background: linear-gradient(180deg, var(--bw-cream) 0%, var(--bw-cream-subtle) 100%);
  border-bottom: 1px solid var(--bw-border);
  padding-block: clamp(44px, 6vw, 84px);
}

.bw-hero__grid {
  display: grid;
  grid-template-columns: 1.08fr 0.92fr;
  align-items: center;
  gap: clamp(32px, 5vw, 64px);
}

.bw-hero__copy h1 {
  font-size: clamp(36px, 4.8vw, 60px);
  font-weight: 500;
  line-height: 1.06;
  max-width: 620px;
}

.bw-hero__lead {
  margin: 20px 0 0;
  max-width: 560px;
  font-size: 16.5px;
  line-height: 1.68;
  color: var(--bw-muted);
}

.bw-hero__actions {
  margin-top: 28px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.bw-hero__assurances {
  margin-top: 32px;
  padding-top: 20px;
  border-top: 1px solid rgba(38, 51, 41, 0.12);
  display: flex;
  flex-wrap: wrap;
  gap: 18px 24px;
  font-size: 13.5px;
  font-weight: 500;
  color: var(--bw-text);

  span {
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }

  svg {
    color: var(--bw-primary);
  }
}

.bw-hero__image-frame {
  border-radius: var(--bw-radius-lg);
  overflow: hidden;
  border: 6px solid #fff;
  box-shadow: var(--bw-shadow-lg);
  aspect-ratio: 4 / 3;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.bw-hero__caption {
  margin: 14px 4px 0;
  font-style: italic;
  font-size: 15.5px;
  color: var(--bw-muted);
}

.bw-section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 34px;
  flex-wrap: wrap;
}

.bw-section-title {
  font-size: clamp(28px, 3.2vw, 40px);
  font-weight: 500;
  line-height: 1.14;
}

.bw-center-head {
  text-align: center;
  max-width: 620px;
  margin: 0 auto 44px;
}

.bw-books-grid,
.bw-books-skeleton {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 28px 24px;
}

.bw-skel-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.bw-skel-cover {
  aspect-ratio: 2 / 3;
  border-radius: 6px;
  background: var(--bw-surface-muted);
}
.bw-skel-line {
  height: 14px;
  border-radius: 4px;
  background: var(--bw-surface-muted);
}

.bw-empty-panel {
  padding: 56px 24px;
  text-align: center;
  border: 1px dashed var(--bw-border-strong);
  border-radius: var(--bw-radius-lg);
  background: var(--bw-cream-subtle);
  color: var(--bw-primary);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;

  h3 { font-size: 24px; }
  p { margin: 0 0 8px; max-width: 420px; }
}

.bw-services-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
}

.bw-service-card {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 26px;
  background: #fff;
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius-lg);
  box-shadow: var(--bw-shadow-xs);
  transition: transform var(--bw-duration) var(--bw-ease), box-shadow var(--bw-duration) var(--bw-ease), border-color var(--bw-duration) ease;

  &:hover {
    transform: translateY(-4px);
    box-shadow: var(--bw-shadow-md);
    border-color: var(--bw-border-strong);
  }

  h3 {
    font-size: 21px;
    line-height: 1.24;
  }

  p {
    margin: 10px 0 22px;
    flex: 1;
    font-size: 14px;
    color: var(--bw-muted);
    line-height: 1.65;
  }
}

.bw-service-card__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.bw-service-card__num {
  font-size: 32px;
  font-weight: 500;
  color: var(--bw-primary);
  line-height: 1;
}

.bw-service-card__icon {
  width: 38px;
  height: 38px;
  border-radius: 9px;
  background: var(--bw-secondary-soft);
  color: var(--bw-secondary);
  display: grid;
  place-items: center;
}

.bw-steps-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 28px;
}

.bw-step-item {
  border-top: 2px solid var(--bw-primary);
  padding-top: 20px;
}

.bw-step-item__num {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--bw-secondary);
}

.bw-step-item h3 {
  margin: 10px 0 8px;
  font-size: 22px;
}

.bw-step-item p {
  margin: 0;
  font-size: 14.5px;
  color: var(--bw-muted);
  line-height: 1.65;
}

.bw-revenue-band {
  width: 100%;
  background: linear-gradient(135deg, #4f6d3c 0%, #5e7f49 60%, #44716e 100%);
  color: #fff;
  padding-block: clamp(48px, 6vw, 72px);
}

.bw-revenue-band__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 32px;
  flex-wrap: wrap;
}

.bw-revenue-band__copy {
  max-width: 620px;
}

.bw-revenue-band__title {
  color: #fff;
  font-size: clamp(28px, 3.2vw, 40px);
}

.bw-revenue-band__desc {
  margin: 12px 0 0;
  font-size: 15.5px;
  line-height: 1.65;
  color: rgba(255, 255, 255, 0.88);
}

.bw-revenue-band__actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.bw-btn-cream {
  background: var(--bw-cream);
  color: var(--bw-ink);
  border-color: var(--bw-cream);

  &:hover {
    background: #fff;
    border-color: #fff;
    color: var(--bw-ink);
  }
}

.bw-btn-outline-light {
  color: #fff;
  border-color: rgba(255, 255, 255, 0.55);

  &:hover {
    background: rgba(255, 255, 255, 0.14);
    border-color: #fff;
    color: #fff;
  }
}

.bw-authors-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 24px;
}

.bw-author-tile {
  display: block;

  h3 {
    margin: 14px 0 4px;
    font-size: 20px;
    transition: color 150ms ease;
  }

  p {
    margin: 0;
    font-size: 13.5px;
    color: var(--bw-muted);
  }

  &:hover h3 {
    color: var(--bw-primary);
  }

  &:hover .bw-author-tile__img img {
    transform: scale(1.04);
  }
}

.bw-author-tile__img {
  aspect-ratio: 4 / 4.3;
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
    transition: transform 350ms var(--bw-ease);
  }
}

.bw-faq-layout {
  display: grid;
  grid-template-columns: 0.78fr 1.22fr;
  gap: clamp(28px, 4vw, 56px);
  align-items: start;
}

.bw-faq-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bw-faq-item {
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius);
  background: #fff;
  overflow: hidden;
  transition: border-color 150ms ease, box-shadow 150ms ease;

  &.is-open {
    border-color: var(--bw-border-strong);
    box-shadow: var(--bw-shadow-xs);
  }
}

.bw-faq-item__q {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 20px;
  border: 0;
  background: transparent;
  text-align: left;
  font-size: 15.5px;
  font-weight: 600;
  color: var(--bw-ink);
  cursor: pointer;
}

.bw-faq-item__chev {
  color: var(--bw-muted);
  flex-shrink: 0;
  transition: transform 180ms var(--bw-ease);
}

.bw-faq-item.is-open .bw-faq-item__chev {
  transform: rotate(180deg);
  color: var(--bw-primary);
}

.bw-faq-item__a {
  padding: 0 20px 18px;

  p {
    margin: 0;
    font-size: 14.5px;
    color: var(--bw-muted);
    line-height: 1.7;
  }
}

@media (max-width: 1024px) {
  .bw-hero__grid {
    grid-template-columns: 1fr;
  }
  .bw-books-grid,
  .bw-books-skeleton,
  .bw-services-grid,
  .bw-steps-grid,
  .bw-authors-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .bw-faq-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .bw-books-grid,
  .bw-books-skeleton,
  .bw-authors-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 18px 14px;
  }
  .bw-services-grid,
  .bw-steps-grid {
    grid-template-columns: 1fr;
  }
}
</style>

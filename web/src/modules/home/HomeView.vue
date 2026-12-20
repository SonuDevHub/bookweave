<template>
  <div class="bw-home">
    <!-- 1. Hero (Cream) -->
    <section class="bw-hero">
      <div class="bw-hero__ring bw-hero__ring--outer" aria-hidden="true" />
      <div class="bw-hero__ring bw-hero__ring--inner" aria-hidden="true" />

      <div class="bw-container bw-hero__grid">
        <div class="bw-hero__copy bw-hero-enter">
          <p class="bw-eyebrow bw-hero__eyebrow">
            <Sparkles :size="13" />
            <span>{{ t('home.eyebrow') }}</span>
          </p>

          <h1>{{ t('home.title') }}</h1>
          <p class="bw-hero__lead">{{ t('home.subtitle') }}</p>

          <div class="bw-hero__actions">
            <BwButton to="/contact" variant="primary" size="lg">
              {{ t('home.ctaPrimary') }}
              <ArrowRight :size="15" />
            </BwButton>
            <BwButton to="/books" variant="neutral" size="lg" class="bw-hero__secondary">
              {{ t('home.ctaSecondary') }}
            </BwButton>
          </div>

          <div class="bw-hero__assurances">
            <span><Leaf :size="14" class="is-sage" /> Author focused</span>
            <span><BookOpen :size="14" class="is-teal" /> Built-in online reader</span>
            <span><Heart :size="14" class="is-sage" /> Transparent royalties</span>
          </div>
        </div>

        <div class="bw-hero__visual bw-hero-enter-delay">
          <div class="bw-hero__image-frame">
            <img
              src="https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=1100&q=85"
              alt="A thoughtfully arranged collection of books in a warm reading space"
              fetchpriority="high"
            />
          </div>

          <div class="bw-hero__quote">
            <Quote :size="17" class="bw-hero__quote-icon" />
            <p>Every book begins with a story worth telling.</p>
            <span>The BookWeave philosophy</span>
          </div>

          <div class="bw-hero__feather" aria-hidden="true">
            <Feather :size="22" :stroke-width="1.35" />
          </div>
        </div>
      </div>
    </section>

    <!-- 2. Discover Books Marquee (White) -->
    <section id="featured-books" class="bw-section bw-home-books">
      <div class="bw-container">
        <RevealBlock>
          <div class="bw-section-head">
            <div>
              <p class="bw-eyebrow">A Shelf Full of Stories</p>
              <h2 class="bw-section-title">
                Discover our books<span class="bw-dot-sage">.</span>
              </h2>
              <p class="bw-section-desc">
                Explore published editions and read free previews or full digital books right here.
              </p>
            </div>
            <RouterLink to="/books" class="bw-link-arrow">
              {{ t('home.viewAllBooks') }}
              <ArrowUpRight :size="15" />
            </RouterLink>
          </div>
        </RevealBlock>
      </div>

      <div v-if="loadingBooks" class="bw-container">
        <div class="bw-books-skeleton">
          <div v-for="n in 4" :key="n" class="bw-skel-card">
            <div class="bw-skel-cover bw-shimmer" />
            <div class="bw-skel-line bw-shimmer" style="width: 75%" />
            <div class="bw-skel-line bw-shimmer" style="width: 45%" />
          </div>
        </div>
      </div>

      <div v-else-if="booksError" class="bw-container bw-books-error">
        <p class="bw-muted">{{ booksError }}</p>
        <BwButton variant="primary" size="sm" @click="loadHomeData">
          <RefreshCw :size="14" /> Try again
        </BwButton>
      </div>

      <template v-else-if="books.length > 0">
        <div
          class="book-marquee"
          :class="{ 'is-paused': marqueePaused }"
          @touchstart.passive="marqueePaused = true"
          @touchend.passive="marqueePaused = false"
          @touchcancel.passive="marqueePaused = false"
          @focusin="marqueePaused = true"
          @focusout="marqueePaused = false"
        >
          <div class="book-marquee-track">
            <div
              v-for="group in [0, 1]"
              :key="group"
              :aria-hidden="group === 1 ? 'true' : undefined"
              class="book-marquee-group"
            >
              <article
                v-for="(book, idx) in marqueeBooks"
                :key="`${group}-${book.id}-${idx}`"
                class="bw-marquee-card"
              >
                <RouterLink :to="`/books/${book.slug}`" class="bw-marquee-card__link" :tabindex="group === 1 ? -1 : undefined">
                  <div class="bw-marquee-card__cover">
                    <img
                      v-if="book.coverImage?.url"
                      :src="book.coverImage.url"
                      :alt="`${book.title} book cover`"
                      loading="lazy"
                      decoding="async"
                    />
                    <div
                      v-else
                      class="bw-marquee-card__fallback"
                      :class="coverToneClass(idx)"
                    >
                      <span class="bw-marquee-card__fb-genre">{{ book.genres?.[0] || 'BookWeave' }}</span>
                      <strong class="bw-marquee-card__fb-title">{{ book.title }}</strong>
                      <i class="bw-marquee-card__fb-rule" />
                      <small>{{ book.author }}</small>
                    </div>
                    <span v-if="book.isFree" class="bw-marquee-card__pill">Free</span>
                  </div>
                  <h3>{{ book.title }}</h3>
                  <p>{{ book.author }}</p>
                </RouterLink>
              </article>
            </div>
          </div>
        </div>
        <p class="bw-marquee-hint">Hover or touch a book to pause</p>
      </template>

      <div v-else class="bw-container">
        <div class="bw-empty-panel">
          <BookOpen :size="30" />
          <h3>Our bookshelf is growing.</h3>
          <p class="bw-muted">Published books will appear here soon.</p>
          <BwButton to="/contact" variant="primary" size="sm">Submit your book</BwButton>
        </div>
      </div>
    </section>

    <!-- 3. Contact / Publish CTA Band (Solid Sage Primary) -->
    <section class="bw-cta-band">
      <div class="bw-cta-band__ring bw-cta-band__ring--top" aria-hidden="true" />
      <div class="bw-cta-band__ring bw-cta-band__ring--bottom" aria-hidden="true" />

      <div class="bw-container bw-cta-band__inner">
        <RevealBlock class="bw-cta-band__copy">
          <p class="bw-eyebrow bw-cta-band__eyebrow">Your Story Starts Here</p>
          <h2>
            Have a story to tell?
            <em>Let’s publish it.</em>
          </h2>
          <p>
            Tell us about yourself and your manuscript. Our editorial team reviews every enquiry personally, creates your author account, and helps bring your book to readers.
          </p>
        </RevealBlock>

        <div class="bw-cta-band__actions">
          <BwButton to="/contact" variant="neutral" size="lg" class="bw-btn-cream">
            Start an Enquiry
            <ArrowUpRight :size="15" />
          </BwButton>
          <BwButton to="/login" variant="ghost" size="lg" class="bw-btn-outline-light">
            Author Sign In
          </BwButton>
        </div>
      </div>
    </section>

    <!-- 4. Publishing Services (Cream) -->
    <section class="bw-section bw-section--cream bw-services-band">
      <div class="bw-services-band__ring bw-services-band__ring--tr" aria-hidden="true" />
      <div class="bw-services-band__ring bw-services-band__ring--bl" aria-hidden="true" />

      <div class="bw-container bw-rel">
        <RevealBlock class="bw-center-head">
          <p class="bw-eyebrow">What We Do</p>
          <h2 class="bw-section-title">Everything your story needs.</h2>
          <p class="bw-center-desc">
            From the first manuscript edit to the finished book, thoughtful support at every stage.
          </p>
          <div class="bw-ornament" aria-hidden="true"><span /><i /><span /></div>
        </RevealBlock>

        <div class="bw-services-grid">
          <RevealBlock
            v-for="(item, idx) in services"
            :key="item.number"
            :delay="(idx % 2 === 0 ? 1 : 2) as 1 | 2"
          >
            <article class="bw-service-card" :class="{ 'is-teal': idx % 2 !== 0 }">
              <div class="bw-service-card__bar" aria-hidden="true" />
              <div class="bw-service-card__top">
                <span class="bw-service-card__num">{{ item.number }}</span>
                <span class="bw-service-card__icon">
                  <component :is="item.icon" :size="19" :stroke-width="1.5" />
                </span>
              </div>
              <h3>{{ item.title }}</h3>
              <p>{{ item.desc }}</p>
              <RouterLink to="/services" class="bw-service-card__link">
                Explore service
                <ArrowRight :size="13" />
              </RouterLink>
              <div class="bw-service-card__rule" aria-hidden="true" />
            </article>
          </RevealBlock>
        </div>

        <RevealBlock class="bw-services-foot">
          <p>Have a specific publishing requirement?</p>
          <BwButton to="/services" variant="primary" size="lg" class="bw-group-btn">
            Explore All Services
            <ArrowUpRight :size="15" />
          </BwButton>
        </RevealBlock>
      </div>
    </section>

    <!-- 5. Four-Step Publishing Journey (White) -->
    <section class="bw-section bw-journey-band">
      <div class="bw-journey-band__ring" aria-hidden="true" />

      <div class="bw-container bw-rel">
        <RevealBlock class="bw-center-head">
          <p class="bw-eyebrow">Your Publishing Journey</p>
          <h2 class="bw-section-title">One story. Four meaningful steps.</h2>
          <p class="bw-center-desc">
            Every stage brings your manuscript closer to becoming a published book.
          </p>
          <div class="bw-ornament" aria-hidden="true"><span /><i /><span /></div>
        </RevealBlock>

        <div class="bw-steps-grid">
          <div class="bw-steps-rail-desktop" aria-hidden="true" />

          <RevealBlock
            v-for="(step, idx) in steps"
            :key="step.num"
            :delay="(idx % 2 === 0 ? 1 : 2) as 1 | 2"
            class="bw-step-wrap"
          >
            <article class="bw-step-item" :class="{ 'is-teal': idx % 2 !== 0 }">
              <div class="bw-step-node">
                <span class="bw-step-circle">
                  <component :is="step.icon" :size="20" :stroke-width="1.5" />
                </span>
                <span class="bw-step-label">STEP {{ step.num }}</span>
              </div>
              <div class="bw-step-body">
                <h3>{{ step.title }}</h3>
                <p>{{ step.desc }}</p>
                <div class="bw-step-rule" aria-hidden="true" />
              </div>
            </article>
          </RevealBlock>
        </div>

        <RevealBlock class="bw-journey-closing">
          <p>
            Your story deserves a beautiful beginning.
            <span>— BookWeave</span>
          </p>
        </RevealBlock>
      </div>
    </section>

    <!-- 6. Why Authors Choose BookWeave (Cream) -->
    <section class="bw-section bw-section--cream bw-why-band">
      <div class="bw-why-band__ring" aria-hidden="true" />

      <div class="bw-container bw-rel bw-why-grid">
        <RevealBlock class="bw-why-intro">
          <p class="bw-eyebrow">Why Authors Choose BookWeave</p>
          <h2 class="bw-why-title">
            Your words deserve more than just a publisher.
          </h2>
          <p class="bw-why-desc">
            From the first manuscript review to digital and print editions, we bring the care, creativity, and transparent guidance to help your book take shape.
          </p>
          <div class="bw-why-tagline">
            <span aria-hidden="true" />
            <em>Your story. Your vision. Your book.</em>
          </div>
          <BwButton to="/contact" variant="primary" size="lg">
            Start Your Publishing Journey
            <ArrowRight :size="16" />
          </BwButton>
        </RevealBlock>

        <div class="bw-benefits-grid">
          <RevealBlock
            v-for="(item, idx) in benefits"
            :key="item.title"
            :delay="(idx % 2 === 0 ? 1 : 2) as 1 | 2"
          >
            <article class="bw-benefit-card" :class="{ 'is-teal': idx % 2 !== 0 }">
              <span class="bw-benefit-icon">
                <component :is="item.icon" :size="20" :stroke-width="1.5" />
              </span>
              <h3>{{ item.title }}</h3>
              <p>{{ item.desc }}</p>
              <div class="bw-benefit-rule" aria-hidden="true" />
            </article>
          </RevealBlock>
        </div>
      </div>
    </section>

    <!-- 7. FAQ Accordion (White) -->
    <section class="bw-section">
      <div class="bw-container bw-faq-layout">
        <RevealBlock>
          <p class="bw-eyebrow">A Little Clarity</p>
          <h2 class="bw-section-title">Questions before the first page?</h2>
          <p class="bw-faq-lead">
            Find answers to common questions about starting your publishing journey with BookWeave.
          </p>
          <RouterLink to="/contact" class="bw-link-arrow bw-link-arrow--teal" style="margin-top: 18px">
            Talk to us <ArrowRight :size="14" />
          </RouterLink>
        </RevealBlock>

        <RevealBlock :delay="1" class="bw-faq-list">
          <article
            v-for="(faq, i) in faqs"
            :key="faq.q"
            class="bw-faq-item"
            :class="{ 'is-open': openFaq === i, 'is-teal': i % 2 !== 0 }"
          >
            <button
              type="button"
              class="bw-faq-item__q"
              :aria-expanded="openFaq === i"
              @click="openFaq = openFaq === i ? -1 : i"
            >
              <span class="bw-faq-item__num">0{{ i + 1 }}</span>
              <span class="bw-faq-item__text">{{ faq.q }}</span>
              <span class="bw-faq-item__plus" aria-hidden="true">
                <Plus :size="15" />
              </span>
            </button>
            <div class="bw-accordion-body" :class="{ 'is-open': openFaq === i }">
              <div class="bw-accordion-inner">
                <p class="bw-faq-item__a">{{ faq.a }}</p>
              </div>
            </div>
          </article>
        </RevealBlock>
      </div>
    </section>

    <!-- 8. Featured Authors (Cream) -->
    <section class="bw-section bw-section--cream">
      <div class="bw-container bw-authors-wrap">
        <RevealBlock class="bw-center-head">
          <p class="bw-eyebrow">The People Behind the Pages</p>
          <h2 class="bw-section-title">
            Meet our authors<span class="bw-dot-teal">.</span>
          </h2>
          <p class="bw-center-desc">
            Discover the voices and minds behind the books we publish.
          </p>
          <div class="bw-authors-rule" aria-hidden="true" />
        </RevealBlock>

        <div v-if="authors.length > 0" class="bw-authors-grid">
          <RevealBlock
            v-for="(author, idx) in authors"
            :key="author.id"
            :delay="(idx % 2 === 0 ? 1 : 2) as 1 | 2"
            class="bw-author-cell"
          >
            <RouterLink :to="`/authors/${author.slug}`" class="bw-author-tile">
              <div class="bw-author-tile__img">
                <img
                  v-if="author.profileImage?.url"
                  :src="author.profileImage.url"
                  :alt="author.name"
                  loading="lazy"
                />
                <span v-else class="bw-author-tile__initial">
                  {{ author.name.charAt(0).toUpperCase() }}
                </span>
              </div>
              <h3>{{ author.name }}</h3>
              <p v-if="author.designation">{{ author.designation }}</p>
            </RouterLink>
          </RevealBlock>
        </div>

        <p v-else class="bw-authors-empty">Authors will appear here soon.</p>

        <div v-if="authors.length > 0" style="text-align: center; margin-top: 34px">
          <RouterLink to="/authors" class="bw-link-arrow bw-link-arrow--teal">
            View all authors <ArrowUpRight :size="15" />
          </RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Compass,
  Feather,
  FileText,
  Heart,
  Leaf,
  PenLine,
  Plus,
  Quote,
  RefreshCw,
  Sparkles,
} from 'lucide-vue-next'
import { apiRequest } from '@/api/client'
import type { AuthorDTO, BookDTO } from '@/types'
import RevealBlock from '@/components/RevealBlock.vue'
import BwButton from '@/components/ui/BwButton.vue'

const { t } = useI18n()
const books = ref<BookDTO[]>([])
const authors = ref<AuthorDTO[]>([])
const loadingBooks = ref(true)
const booksError = ref('')
const openFaq = ref(0)
const marqueePaused = ref(false)

const coverTones = [
  'cover-night',
  'cover-forest',
  'cover-sun',
  'cover-mist',
  'cover-letters',
  'cover-city',
  'cover-roads',
  'cover-sky',
]

function coverToneClass(idx: number) {
  return coverTones[idx % coverTones.length]
}

const marqueeBooks = computed(() => {
  if (!books.value.length) return []
  const result: BookDTO[] = []
  while (result.length < 8) {
    result.push(...books.value)
  }
  return result.slice(0, Math.max(8, books.value.length))
})

const services = [
  {
    number: '01',
    title: 'Manuscript Editing & Proofreading',
    desc: 'Improve clarity, structure, and language while keeping your original voice and creative vision intact.',
    icon: FileText,
  },
  {
    number: '02',
    title: 'Cover & Book Design',
    desc: 'Create a distinctive book cover and thoughtfully designed interior that bring your story to life.',
    icon: PenLine,
  },
  {
    number: '03',
    title: 'Publishing & ISBN Assistance',
    desc: 'Get guidance on publishing requirements, ISBN assistance, and the essential steps towards publication.',
    icon: BookOpen,
  },
  {
    number: '04',
    title: 'Printing & Distribution Guidance',
    desc: 'Sell digital editions on BookWeave, link Amazon or Flipkart copies, and track transparent royalties.',
    icon: Compass,
  },
]

const steps = [
  {
    num: '01',
    title: 'Submit publishing enquiry',
    desc: 'Tell us about yourself, your manuscript, and the idea behind your book.',
    icon: FileText,
  },
  {
    num: '02',
    title: 'Editorial call & onboarding',
    desc: 'Our team contacts you personally, creates your author account, and plans your journey.',
    icon: Compass,
  },
  {
    num: '03',
    title: 'Prepare & review your book',
    desc: 'Refine editing, cover design, and pricing until your book identity is ready.',
    icon: PenLine,
  },
  {
    num: '04',
    title: 'Publish & track royalties',
    desc: 'Go live for readers and monitor monthly revenue updates inside Author Studio.',
    icon: BookOpen,
  },
]

const benefits = [
  {
    icon: Feather,
    title: 'Your voice comes first',
    desc: 'Your story stays at the heart of every publishing decision.',
  },
  {
    icon: PenLine,
    title: 'Thoughtful craftsmanship',
    desc: 'Careful attention to the words, cover design, and reading details.',
  },
  {
    icon: Compass,
    title: 'Guidance that matters',
    desc: 'Clear direction from enquiry to live digital and print editions.',
  },
  {
    icon: Heart,
    title: 'Made for storytellers',
    desc: 'A calm publishing experience with transparent royalty tracking.',
  },
]

const faqs = [
  {
    q: 'How do I get an account and publish my book?',
    a: 'Submit your details and book information through our publication enquiry form. Our team reviews it, contacts you personally, and creates your author account and book listing.',
  },
  {
    q: 'Can I enquire before my manuscript is finished?',
    a: 'Yes. You can contact us while writing, editing, or after completing your manuscript. Share your current stage so we can guide your next steps.',
  },
  {
    q: 'How do readers read books on BookWeave?',
    a: 'Readers can preview sample pages directly and read free or purchased PDF editions in our built-in online reader across phone, tablet, and desktop.',
  },
  {
    q: 'Can I also link my Amazon or Flipkart paperback?',
    a: 'Yes. Every book page supports external bookstore links so readers can choose between reading digitally here or buying the physical edition.',
  },
]

async function loadHomeData() {
  loadingBooks.value = true
  booksError.value = ''
  try {
    const [bRes, aRes] = await Promise.all([
      apiRequest<{ data: BookDTO[] }>('/books?limit=12&sort=newest'),
      apiRequest<{ data: AuthorDTO[] }>('/authors'),
    ])
    books.value = bRes.data || []
    authors.value = (aRes.data || []).slice(0, 4)
  } catch (err: any) {
    booksError.value = err?.message || 'Unable to load published books.'
  } finally {
    loadingBooks.value = false
  }
}

onMounted(loadHomeData)
</script>

<style scoped lang="scss">
.bw-home {
  width: 100%;
  overflow-x: clip;
}

.bw-rel {
  position: relative;
  z-index: 1;
}

.bw-dot-sage { color: var(--bw-primary); }
.bw-dot-teal { color: var(--bw-secondary); }

/* ── 1. Hero ─────────────────────────────────────────────── */
.bw-hero {
  position: relative;
  width: 100%;
  overflow: hidden;
  background: var(--bw-cream);
  padding-block: clamp(44px, 6vw, 84px);
}

.bw-hero__ring {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;

  &--outer {
    right: -96px;
    top: -80px;
    width: 360px;
    height: 360px;
    border: 1px solid rgba(94, 127, 73, 0.12);
  }

  &--inner {
    right: -40px;
    top: -32px;
    width: 224px;
    height: 224px;
    border: 1px solid rgba(64, 137, 155, 0.12);
  }
}

.bw-hero__grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 1.06fr 0.94fr;
  align-items: center;
  gap: clamp(36px, 5vw, 60px);
}

.bw-hero__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--bw-secondary);
}

.bw-hero__copy h1 {
  margin-top: 6px;
  font-size: clamp(34px, 4.6vw, 56px);
  font-weight: 400;
  line-height: 1.1;
  letter-spacing: -0.02em;
  max-width: 580px;
}

.bw-hero__lead {
  margin: 18px 0 0;
  max-width: 510px;
  font-size: clamp(14.5px, 1.4vw, 16px);
  line-height: 1.75;
  color: var(--bw-muted);
}

.bw-hero__actions {
  margin-top: 26px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.bw-hero__secondary {
  background: transparent;
  border-color: rgba(94, 127, 73, 0.3);

  &:hover {
    background: #fff;
  }
}

.bw-hero__assurances {
  margin-top: 28px;
  padding-top: 20px;
  border-top: 1px solid rgba(94, 127, 73, 0.16);
  display: flex;
  flex-wrap: wrap;
  gap: 12px 22px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--bw-muted);

  span {
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }

  .is-sage { color: var(--bw-primary); }
  .is-teal { color: var(--bw-secondary); }
}

.bw-hero__visual {
  position: relative;
  width: 100%;
  max-width: 500px;
  margin-inline: auto;
  padding-bottom: 24px;
}

.bw-hero__image-frame {
  overflow: hidden;
  border-radius: 42% 42% 6px 6px / 34% 34% 6px 6px;
  border: 6px solid #fff;
  box-shadow: var(--bw-shadow-lg);
  background: var(--bw-cream-subtle);

  img {
    width: 100%;
    height: clamp(260px, 34vw, 400px);
    object-fit: cover;
    transition: transform 700ms var(--bw-ease);
  }

  @media (hover: hover) {
    &:hover img {
      transform: scale(1.02);
    }
  }
}

.bw-hero__quote {
  position: absolute;
  bottom: 0;
  left: -14px;
  max-width: 215px;
  padding: 15px 16px;
  background: #fff;
  border: 1px solid var(--bw-border);
  box-shadow: var(--bw-shadow-md);
  animation: bw-float 6s ease-in-out infinite;

  p {
    margin: 8px 0 0;
    font-family: var(--bw-font-serif);
    font-size: 15px;
    line-height: 1.35;
    color: var(--bw-ink);
  }

  span {
    display: block;
    margin-top: 8px;
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--bw-secondary);
  }
}

.bw-hero__quote-icon {
  color: var(--bw-secondary);
}

.bw-hero__feather {
  position: absolute;
  right: -12px;
  top: 32px;
  width: 54px;
  height: 54px;
  border-radius: 50%;
  background: var(--bw-secondary);
  color: #fff;
  display: grid;
  place-items: center;
  animation: bw-soft-pulse 4s ease-in-out infinite;
}

/* ── 2. Section Heads & Books Marquee ────────────────────── */
.bw-home-books {
  overflow: hidden;
}

.bw-section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 32px;
  flex-wrap: wrap;
}

.bw-section-title {
  font-size: clamp(26px, 3.2vw, 38px);
  font-weight: 400;
  line-height: 1.15;
}

.bw-section-desc {
  margin: 10px 0 0;
  max-width: 500px;
  font-size: 14px;
  color: var(--bw-muted);
  line-height: 1.65;
}

.bw-center-head {
  text-align: center;
  max-width: 640px;
  margin: 0 auto clamp(36px, 4.5vw, 52px);
}

.bw-center-desc {
  margin: 12px auto 0;
  max-width: 490px;
  font-size: 14px;
  line-height: 1.65;
  color: var(--bw-muted);
}

.book-marquee {
  width: 100%;
  overflow: hidden;
  padding-block: 8px;
}

.book-marquee-track {
  display: flex;
  width: max-content;
  animation: bw-marquee-scroll 42s linear infinite;
  will-change: transform;
}

.book-marquee:hover .book-marquee-track,
.book-marquee.is-paused .book-marquee-track {
  animation-play-state: paused;
}

.book-marquee-group {
  display: flex;
  flex: 0 0 auto;
  align-items: flex-start;
  gap: 20px;
  padding-right: 20px;
}

.bw-marquee-card {
  width: 175px;
  flex: 0 0 175px;
  min-width: 0;
}

.bw-marquee-card__link {
  display: block;

  @media (hover: hover) {
    &:hover .bw-marquee-card__cover {
      transform: translateY(-5px);
      box-shadow: var(--bw-shadow-book);
    }

    &:hover .bw-marquee-card__cover img {
      transform: scale(1.03);
    }

    &:hover h3 {
      color: var(--bw-primary);
    }
  }

  &:active .bw-marquee-card__cover {
    transform: scale(0.98);
  }
}

.bw-marquee-card__cover {
  position: relative;
  height: 260px;
  overflow: hidden;
  background: var(--bw-cream);
  border: 1px solid var(--bw-border);
  box-shadow: var(--bw-shadow-sm);
  transition: transform 420ms var(--bw-ease), box-shadow 420ms var(--bw-ease);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 500ms var(--bw-ease);
  }
}

.bw-marquee-card__fallback {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 20px 14px;
  text-align: center;
}

.bw-marquee-card__fb-genre {
  font-size: 9px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.bw-marquee-card__fb-title {
  font-family: var(--bw-font-serif);
  font-size: 21px;
  font-weight: 400;
  line-height: 1.15;
}

.bw-marquee-card__fb-rule {
  display: block;
  width: 34px;
  border-top: 1px solid currentColor;
}

.bw-marquee-card__pill {
  position: absolute;
  left: 8px;
  bottom: 8px;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--bw-primary);
  color: #fff;
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.bw-marquee-card h3 {
  margin: 12px 0 0;
  font-family: var(--bw-font-serif);
  font-size: 16px;
  font-weight: 400;
  line-height: 1.28;
  color: var(--bw-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 200ms ease;
}

.bw-marquee-card p {
  margin: 3px 0 0;
  font-size: 12.5px;
  color: var(--bw-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bw-marquee-hint {
  margin: 14px 0 0;
  text-align: center;
  font-size: 9.5px;
  font-weight: 500;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--bw-muted);
}

.bw-books-skeleton {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
}

.bw-skel-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bw-skel-cover {
  aspect-ratio: 2 / 3;
  border: 1px solid var(--bw-border);
}

.bw-skel-line {
  height: 13px;
  border-radius: 3px;
}

.bw-books-error,
.bw-empty-panel {
  padding: 44px 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: var(--bw-primary);

  h3 { font-size: 22px; }
  p { margin: 0 0 6px; font-size: 14px; }
}

/* ── 3. Primary Sage CTA Band ────────────────────────────── */
.bw-cta-band {
  position: relative;
  width: 100%;
  overflow: hidden;
  background: var(--bw-primary);
  color: #fff;
  padding-block: clamp(42px, 5vw, 56px);
}

.bw-cta-band__ring {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;

  &--top {
    right: -64px;
    top: -80px;
    width: 260px;
    height: 260px;
    border: 1px solid rgba(255, 255, 255, 0.12);
  }

  &--bottom {
    left: -80px;
    bottom: -96px;
    width: 224px;
    height: 224px;
    border: 1px solid rgba(64, 137, 155, 0.35);
  }
}

.bw-cta-band__inner {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 28px;
  flex-wrap: wrap;
}

.bw-cta-band__copy {
  max-width: 640px;

  h2 {
    color: #fff;
    font-size: clamp(26px, 3.2vw, 38px);
    font-weight: 400;
    line-height: 1.18;

    em {
      font-style: italic;
      color: rgba(247, 238, 220, 0.85);
    }
  }

  p:last-child {
    margin: 12px 0 0;
    font-size: 14.5px;
    line-height: 1.65;
    color: rgba(255, 255, 255, 0.82);
  }
}

.bw-cta-band__eyebrow {
  color: rgba(247, 238, 220, 0.78);
}

.bw-cta-band__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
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
  border-color: rgba(255, 255, 255, 0.45);

  &:hover {
    background: rgba(255, 255, 255, 0.12);
    border-color: #fff;
    color: #fff;
  }
}

/* ── 4. Publishing Services ──────────────────────────────── */
.bw-services-band {
  position: relative;
  overflow: hidden;
}

.bw-services-band__ring {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;

  &--tr {
    right: -96px;
    top: -80px;
    width: 300px;
    height: 300px;
    border: 1px solid rgba(64, 137, 155, 0.12);
  }

  &--bl {
    left: -96px;
    bottom: 0;
    width: 260px;
    height: 260px;
    border: 1px solid rgba(94, 127, 73, 0.12);
  }
}

.bw-services-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
}

.bw-service-card {
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 24px;
  overflow: hidden;
  background: #fff;
  border: 1px solid var(--bw-border);
  box-shadow: var(--bw-shadow-xs);
  transition: transform 420ms var(--bw-ease), box-shadow 420ms var(--bw-ease);

  @media (hover: hover) {
    &:hover {
      transform: translateY(-5px);
      box-shadow: var(--bw-shadow-lg);
    }

    &:hover .bw-service-card__bar {
      transform: scaleX(1);
    }

    &:hover .bw-service-card__icon {
      background: var(--bw-primary);
      color: #fff;
      transform: rotate(6deg);
    }

    &:hover .bw-service-card__link {
      gap: 11px;
      border-color: var(--bw-primary);
    }

    &:hover .bw-service-card__rule {
      width: 56px;
    }

    &.is-teal:hover .bw-service-card__icon {
      background: var(--bw-secondary);
    }

    &.is-teal:hover .bw-service-card__link {
      border-color: var(--bw-secondary);
    }
  }

  h3 {
    margin-top: 26px;
    font-size: 19.5px;
    font-weight: 400;
    line-height: 1.3;
  }

  p {
    margin: 12px 0 0;
    flex: 1;
    font-size: 13.5px;
    line-height: 1.68;
    color: var(--bw-muted);
  }
}

.bw-service-card__bar {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 3px;
  background: var(--bw-primary);
  transform-origin: left;
  transform: scaleX(0);
  transition: transform 450ms var(--bw-ease);

  .is-teal & {
    background: var(--bw-secondary);
  }

  /* Show subtle accent bar permanently on touch screens */
  @media (hover: none) {
    transform: scaleX(1);
    opacity: 0.7;
  }
}

.bw-service-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.bw-service-card__num {
  font-family: var(--bw-font-serif);
  font-size: 36px;
  line-height: 1;
  color: rgba(94, 127, 73, 0.72);
  transition: color 300ms ease;

  .is-teal & {
    color: rgba(64, 137, 155, 0.72);
  }
}

.bw-service-card__icon {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(94, 127, 73, 0.1);
  color: var(--bw-primary);
  display: grid;
  place-items: center;
  transition: transform 300ms var(--bw-ease), background 300ms ease, color 300ms ease;

  .is-teal & {
    background: rgba(64, 137, 155, 0.1);
    color: var(--bw-secondary);
  }
}

.bw-service-card__link {
  margin-top: 22px;
  padding-bottom: 4px;
  width: fit-content;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.13em;
  text-transform: uppercase;
  color: var(--bw-primary);
  border-bottom: 1px solid rgba(94, 127, 73, 0.32);
  transition: gap 260ms var(--bw-ease), border-color 260ms ease;

  .is-teal & {
    color: var(--bw-secondary);
    border-color: rgba(64, 137, 155, 0.32);
  }
}

.bw-service-card__rule {
  margin-top: 18px;
  width: 32px;
  height: 1px;
  background: rgba(94, 127, 73, 0.4);
  transition: width 420ms var(--bw-ease);

  .is-teal & {
    background: rgba(64, 137, 155, 0.4);
  }
}

.bw-services-foot {
  margin-top: 44px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;

  p {
    margin: 0;
    font-size: 13.5px;
    color: var(--bw-muted);
    text-align: center;
  }
}

/* ── 5. Four-Step Publishing Journey ─────────────────────── */
.bw-journey-band {
  position: relative;
  overflow: hidden;
}

.bw-journey-band__ring {
  position: absolute;
  right: -160px;
  top: 40px;
  width: 380px;
  height: 380px;
  border-radius: 50%;
  border: 1px solid rgba(64, 137, 155, 0.12);
  pointer-events: none;
}

.bw-steps-grid {
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 32px;
}

.bw-steps-rail-desktop {
  position: absolute;
  left: 12.5%;
  right: 12.5%;
  top: 25px;
  height: 1px;
  background: linear-gradient(90deg, var(--bw-primary), var(--bw-secondary), var(--bw-primary));
  opacity: 0.65;
}

.bw-step-item {
  position: relative;
  text-align: center;

  @media (hover: hover) {
    &:hover .bw-step-circle {
      transform: scale(1.1);
      background: var(--bw-primary);
      border-color: var(--bw-primary);
      color: #fff;
    }

    &.is-teal:hover .bw-step-circle {
      background: var(--bw-secondary);
      border-color: var(--bw-secondary);
    }

    &:hover .bw-step-rule {
      width: 56px;
    }

    &:hover h3 {
      color: var(--bw-primary);
    }

    &.is-teal:hover h3 {
      color: var(--bw-secondary);
    }
  }
}

.bw-step-node {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.bw-step-circle {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background: #fff;
  border: 1px solid rgba(94, 127, 73, 0.42);
  color: var(--bw-primary);
  display: grid;
  place-items: center;
  transition: transform 360ms var(--bw-ease), background 300ms ease, color 300ms ease, border-color 300ms ease;

  .is-teal & {
    border-color: rgba(64, 137, 155, 0.42);
    color: var(--bw-secondary);
  }
}

.bw-step-label {
  margin-top: 12px;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.2em;
  color: var(--bw-primary);

  .is-teal & {
    color: var(--bw-secondary);
  }
}

.bw-step-body {
  margin-top: 20px;

  h3 {
    font-size: 19px;
    font-weight: 400;
    line-height: 1.3;
    transition: color 240ms ease;
  }

  p {
    margin: 10px auto 0;
    max-width: 250px;
    font-size: 13.5px;
    line-height: 1.65;
    color: var(--bw-muted);
  }
}

.bw-step-rule {
  margin: 18px auto 0;
  width: 28px;
  height: 2px;
  background: rgba(94, 127, 73, 0.5);
  transition: width 360ms var(--bw-ease);

  .is-teal & {
    background: rgba(64, 137, 155, 0.5);
  }
}

.bw-journey-closing {
  margin-top: 52px;
  padding-top: 28px;
  border-top: 1px solid var(--bw-border);
  text-align: center;

  p {
    margin: 0;
    font-family: var(--bw-font-serif);
    font-size: clamp(16px, 1.8vw, 18.5px);
    font-style: italic;
    color: var(--bw-muted);

    span {
      margin-left: 8px;
      font-style: normal;
      color: var(--bw-secondary);
    }
  }
}

/* ── 6. Why Authors Choose BookWeave ─────────────────────── */
.bw-why-band {
  position: relative;
  overflow: hidden;
}

.bw-why-band__ring {
  position: absolute;
  right: -110px;
  top: -96px;
  width: 360px;
  height: 360px;
  border-radius: 50%;
  border: 1px solid rgba(64, 137, 155, 0.12);
  pointer-events: none;
}

.bw-why-grid {
  display: grid;
  grid-template-columns: 0.9fr 1.1fr;
  align-items: center;
  gap: clamp(40px, 5vw, 72px);
}

.bw-why-title {
  margin-top: 6px;
  font-size: clamp(28px, 3.6vw, 42px);
  font-weight: 400;
  line-height: 1.16;
  max-width: 480px;
}

.bw-why-desc {
  margin: 18px 0 0;
  max-width: 480px;
  font-size: 15px;
  line-height: 1.75;
  color: var(--bw-muted);
}

.bw-why-tagline {
  margin: 24px 0 28px;
  display: flex;
  align-items: center;
  gap: 12px;

  span {
    width: 36px;
    height: 1px;
    background: var(--bw-secondary);
  }

  em {
    font-family: var(--bw-font-serif);
    font-style: italic;
    font-size: 17px;
    color: var(--bw-secondary);
  }
}

.bw-benefits-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 32px 36px;
}

.bw-benefit-card {
  height: 100%;
  border-top: 1px solid rgba(94, 127, 73, 0.35);
  padding-top: 22px;

  &.is-teal {
    border-color: rgba(64, 137, 155, 0.42);
  }

  h3 {
    margin-top: 16px;
    font-size: 20px;
    font-weight: 400;
    line-height: 1.3;
  }

  p {
    margin: 10px 0 0;
    font-size: 14px;
    line-height: 1.68;
    color: var(--bw-muted);
  }

  @media (hover: hover) {
    &:hover .bw-benefit-icon {
      transform: scale(1.08);
      background: var(--bw-primary);
      color: #fff;
    }

    &.is-teal:hover .bw-benefit-icon {
      background: var(--bw-secondary);
    }

    &:hover .bw-benefit-rule {
      width: 56px;
    }
  }
}

.bw-benefit-icon {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(94, 127, 73, 0.1);
  color: var(--bw-primary);
  display: grid;
  place-items: center;
  transition: transform 280ms var(--bw-ease), background 280ms ease, color 280ms ease;

  .is-teal & {
    background: rgba(64, 137, 155, 0.1);
    color: var(--bw-secondary);
  }
}

.bw-benefit-rule {
  margin-top: 18px;
  width: 32px;
  height: 1px;
  background: rgba(94, 127, 73, 0.5);
  transition: width 380ms var(--bw-ease);

  .is-teal & {
    background: rgba(64, 137, 155, 0.5);
  }
}

/* ── 7. FAQ Smooth Accordion ─────────────────────────────── */
.bw-faq-layout {
  display: grid;
  grid-template-columns: 0.72fr 1.28fr;
  gap: clamp(28px, 5vw, 64px);
  align-items: start;
}

.bw-faq-lead {
  margin: 12px 0 0;
  font-size: 14px;
  line-height: 1.7;
  color: var(--bw-muted);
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
  transition: background 280ms ease, border-color 280ms ease, box-shadow 280ms ease;

  &.is-open {
    background: var(--bw-cream);
    border-color: rgba(94, 127, 73, 0.28);
    box-shadow: var(--bw-shadow-xs);
  }

  &.is-teal.is-open {
    border-color: rgba(64, 137, 155, 0.3);
  }
}

.bw-faq-item__q {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 20px;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.bw-faq-item__num {
  font-family: var(--bw-font-serif);
  font-size: 14px;
  color: rgba(94, 127, 73, 0.78);
  flex-shrink: 0;

  .is-teal & {
    color: rgba(64, 137, 155, 0.85);
  }
}

.bw-faq-item__text {
  flex: 1;
  font-family: var(--bw-font-serif);
  font-size: clamp(15px, 1.5vw, 18px);
  font-weight: 400;
  line-height: 1.35;
  color: var(--bw-ink);
}

.bw-faq-item__plus {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1px solid var(--bw-border);
  background: #fff;
  color: var(--bw-primary);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  transition: transform 280ms var(--bw-ease), background 260ms ease, color 260ms ease, border-color 260ms ease;

  .is-teal & {
    color: var(--bw-secondary);
  }

  .is-open & {
    transform: rotate(45deg);
    background: var(--bw-primary);
    border-color: var(--bw-primary);
    color: #fff;
  }

  .is-teal.is-open & {
    background: var(--bw-secondary);
    border-color: var(--bw-secondary);
  }
}

.bw-faq-item__a {
  margin: 0;
  padding: 12px 20px 20px 52px;
  border-top: 1px solid rgba(94, 127, 73, 0.12);
  font-size: 14px;
  line-height: 1.72;
  color: var(--bw-muted);

  .is-teal & {
    border-color: rgba(64, 137, 155, 0.16);
  }
}

/* ── 8. Featured Authors ─────────────────────────────────── */
.bw-authors-wrap {
  max-width: 1080px;
}

.bw-authors-rule {
  margin: 20px auto 0;
  width: 48px;
  height: 1px;
  background: rgba(64, 137, 155, 0.6);
}

.bw-authors-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 24px;
}

.bw-author-tile {
  display: block;
  text-align: center;

  h3 {
    margin: 14px 0 0;
    font-family: var(--bw-font-serif);
    font-size: 18px;
    font-weight: 400;
    color: var(--bw-ink);
    transition: color 240ms ease;
  }

  p {
    margin: 4px 0 0;
    font-size: 12.5px;
    color: var(--bw-muted);
  }

  @media (hover: hover) {
    &:hover .bw-author-tile__img {
      transform: translateY(-4px);
      box-shadow: var(--bw-shadow-md);
    }

    &:hover .bw-author-tile__img img {
      transform: scale(1.05);
    }

    &:hover h3 {
      color: var(--bw-secondary);
    }
  }
}

.bw-author-tile__img {
  aspect-ratio: 4 / 4.5;
  overflow: hidden;
  background: var(--bw-cover-mist);
  border: 1px solid var(--bw-border);
  box-shadow: var(--bw-shadow-xs);
  transition: transform 380ms var(--bw-ease), box-shadow 380ms var(--bw-ease);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 650ms var(--bw-ease);
  }
}

.bw-author-tile__initial {
  height: 100%;
  display: grid;
  place-items: center;
  background: linear-gradient(145deg, var(--bw-cover-mist), var(--bw-cream));
  font-family: var(--bw-font-serif);
  font-size: 52px;
  color: var(--bw-secondary);
}

.bw-authors-empty {
  text-align: center;
  font-size: 14px;
  color: var(--bw-muted);
  padding-block: 24px;
}

/* ── Responsive Breakpoints (Mobile-first comfort) ───────── */
@media (max-width: 1024px) {
  .bw-hero__grid,
  .bw-why-grid,
  .bw-faq-layout {
    grid-template-columns: 1fr;
  }

  .bw-why-intro {
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .bw-services-grid,
  .bw-books-skeleton {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .bw-steps-rail-desktop {
    display: none;
  }

  .bw-steps-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 32px 24px;
  }
}

@media (max-width: 640px) {
  .bw-hero {
    padding-block: 36px 48px;
  }

  .bw-hero__actions {
    width: 100%;

    :deep(.bw-btn) {
      flex: 1 1 auto;
    }
  }

  .bw-hero__visual {
    max-width: 360px;
    padding-bottom: 18px;
  }

  .bw-hero__image-frame img {
    height: 270px;
  }

  .bw-hero__quote {
    left: 4px;
    bottom: -6px;
    max-width: 185px;
    padding: 12px 13px;

    p { font-size: 13.5px; }
  }

  .bw-hero__feather {
    right: 4px;
    top: 18px;
    width: 44px;
    height: 44px;
  }

  .book-marquee-track {
    animation-duration: 32s;
  }

  .book-marquee-group {
    gap: 14px;
    padding-right: 14px;
  }

  .bw-marquee-card {
    width: 142px;
    flex-basis: 142px;
  }

  .bw-marquee-card__cover {
    height: 214px;
  }

  .bw-marquee-card__fb-title {
    font-size: 18px;
  }

  .bw-services-grid,
  .bw-benefits-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  /* Mobile vertical timeline rail for the 4 publishing steps */
  .bw-steps-grid {
    grid-template-columns: 1fr;
    gap: 24px;
    padding-left: 4px;
  }

  .bw-step-wrap:not(:last-child) .bw-step-item::before {
    content: '';
    position: absolute;
    left: 24px;
    top: 52px;
    bottom: -24px;
    width: 1px;
    background: linear-gradient(180deg, rgba(94, 127, 73, 0.4), rgba(64, 137, 155, 0.35));
  }

  .bw-step-item {
    display: flex;
    align-items: flex-start;
    gap: 16px;
    text-align: left;
  }

  .bw-step-node {
    flex-shrink: 0;
  }

  .bw-step-label {
    display: none;
  }

  .bw-step-body {
    margin-top: 2px;

    p {
      margin: 6px 0 0;
      max-width: none;
    }
  }

  .bw-step-rule {
    margin: 12px 0 0;
  }

  .bw-authors-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px 14px;
  }

  .bw-faq-item__q {
    padding: 15px 14px;
    gap: 10px;
  }

  .bw-faq-item__a {
    padding: 10px 14px 16px 38px;
    font-size: 13.5px;
  }
}
</style>

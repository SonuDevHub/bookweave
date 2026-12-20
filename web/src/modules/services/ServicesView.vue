<template>
  <div>
    <section class="bw-page-head">
      <div class="bw-container">
        <p class="bw-eyebrow">Publishing Services</p>
        <h1>Thoughtful support for every stage of your book.</h1>
        <p class="bw-lead">
          Tell us about your book through our publication enquiry form. Our editorial team will contact you, set up your account, and guide your book to launch.
        </p>
      </div>
    </section>

    <section class="bw-section bw-section--compact">
      <div class="bw-container bw-svc-grid">
        <article v-for="svc in services" :id="svc.id" :key="svc.id" class="bw-svc-card">
          <div class="bw-svc-card__icon">
            <component :is="svc.icon" :size="22" />
          </div>
          <h2>{{ svc.title }}</h2>
          <p>{{ svc.description }}</p>
          <ul>
            <li v-for="item in svc.items" :key="item">{{ item }}</li>
          </ul>
          <RouterLink to="/contact" class="bw-link-arrow">
            Enquire about this service <ArrowRight :size="14" />
          </RouterLink>
        </article>
      </div>
    </section>

    <section class="bw-section bw-section--cream bw-section--bordered bw-section--compact">
      <div class="bw-container bw-svc-cta">
        <div>
          <h2 style="font-size: clamp(26px, 3vw, 34px)">Ready to publish your manuscript?</h2>
          <p class="bw-muted" style="margin: 8px 0 0; font-size: 15px">
            Submit your details and manuscript info — our editorial team will review, contact you personally, and set up your account and book.
          </p>
        </div>
        <div style="display: flex; gap: 12px; flex-wrap: wrap">
          <BwButton to="/contact" variant="primary" size="lg">Publish Enquiry Form</BwButton>
          <BwButton to="/login" variant="neutral" size="lg">Author Sign In</BwButton>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ArrowRight, BookOpen, Compass, Palette, PenLine } from 'lucide-vue-next'
import BwButton from '@/components/ui/BwButton.vue'

const services = [
  {
    id: 'editing',
    title: 'Editing & Proofreading',
    description: 'Improve clarity, grammar, pacing, and readability while keeping your unique writing voice intact.',
    items: ['Line editing & proofreading', 'Structure & narrative flow', 'Style-sheet consistency'],
    icon: PenLine,
  },
  {
    id: 'design',
    title: 'Book Cover & Interior Design',
    description: 'Present your book with a considered cover and crisp, print-ready interior typography.',
    items: ['Custom cover design', 'Interior typesetting & PDF layout', 'Print & eBook ready exports'],
    icon: Palette,
  },
  {
    id: 'publishing',
    title: 'Publishing & ISBN Support',
    description: 'Guided assistance with ISBN requirements, metadata, SEO discovery, and catalogue launch.',
    items: ['ISBN registration guidance', 'Online eBook publishing on BookWeave', 'Author Studio onboarding'],
    icon: BookOpen,
  },
  {
    id: 'distribution',
    title: 'Distribution & Royalties',
    description: 'Reach readers digitally and link physical copies across Amazon, Flipkart, and direct channels.',
    items: ['Digital PDF sales & reader access', 'External bookstore link integration', 'Monthly royalty reporting'],
    icon: Compass,
  },
]
</script>

<style scoped lang="scss">
.bw-svc-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
}

.bw-svc-card {
  display: flex;
  flex-direction: column;
  padding: 32px;
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius-lg);
  background: #fff;
  box-shadow: var(--bw-shadow-xs);
  transition: transform var(--bw-duration) var(--bw-ease), box-shadow var(--bw-duration) var(--bw-ease);

  &:hover {
    transform: translateY(-3px);
    box-shadow: var(--bw-shadow-md);
  }

  h2 { font-size: 26px; }
  p {
    margin: 10px 0 18px;
    font-size: 15px;
    color: var(--bw-muted);
    line-height: 1.7;
  }
  ul {
    margin: 0 0 24px;
    padding-left: 18px;
    flex: 1;
    color: var(--bw-text);
    font-size: 14.5px;
    line-height: 1.95;
  }
}

.bw-svc-card__icon {
  width: 46px;
  height: 46px;
  border-radius: 10px;
  background: var(--bw-primary-soft);
  color: var(--bw-primary);
  display: grid;
  place-items: center;
  margin-bottom: 18px;
}

.bw-svc-cta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
}

@media (max-width: 768px) {
  .bw-svc-grid {
    grid-template-columns: 1fr;
  }
}
</style>

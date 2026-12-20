<template>
  <div>
    <section class="bw-page-head">
      <div class="bw-container">
        <p class="bw-eyebrow bw-eyebrow--sage">Our Services</p>
        <h1>Thoughtful support for every stage of your book.</h1>
        <div class="bw-svc-head-row">
          <p class="bw-lead" style="margin: 0">
            Tell us about your book through our publication enquiry form. Our editorial team will contact you, set up your account, and guide your book to launch.
          </p>
          <RouterLink to="/contact" class="bw-link-arrow">
            Discuss your book <ArrowRight :size="15" />
          </RouterLink>
        </div>
      </div>
    </section>

    <section class="bw-section bw-section--compact">
      <div class="bw-container">
        <div class="bw-svc-hairline-grid">
          <RevealBlock
            v-for="(svc, idx) in services"
            :key="svc.id"
            :delay="(idx % 2 === 0 ? 1 : 2) as 1 | 2"
          >
            <article :id="svc.id" class="bw-svc-row" :class="{ 'is-teal': idx % 2 !== 0 }">
              <div class="bw-svc-row__icon">
                <component :is="svc.icon" :size="21" :stroke-width="1.55" />
              </div>
              <div class="bw-svc-row__body">
                <h2>{{ svc.title }}</h2>
                <p>{{ svc.description }}</p>
                <ul>
                  <li v-for="item in svc.items" :key="item">
                    <span aria-hidden="true" />
                    {{ item }}
                  </li>
                </ul>
                <RouterLink to="/contact" class="bw-link-arrow" :class="{ 'bw-link-arrow--teal': idx % 2 !== 0 }">
                  Enquire about this service <ArrowRight :size="14" />
                </RouterLink>
              </div>
            </article>
          </RevealBlock>
        </div>
      </div>
    </section>

    <section class="bw-section bw-section--cream bw-section--bordered bw-section--compact">
      <div class="bw-container bw-svc-cta">
        <RevealBlock>
          <h2 class="bw-svc-cta__title">Have a manuscript in mind?</h2>
          <p class="bw-muted" style="margin: 8px 0 0; font-size: 14.5px">
            Tell us about your book. Our team will contact you personally and handle the next steps with you.
          </p>
        </RevealBlock>
        <div class="bw-svc-cta__actions">
          <BwButton to="/contact" variant="primary" size="lg">
            Start an enquiry <ArrowRight :size="15" />
          </BwButton>
          <BwButton to="/login" variant="neutral" size="lg">Author Sign In</BwButton>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ArrowRight, BookOpen, Compass, Palette, PenLine } from 'lucide-vue-next'
import BwButton from '@/components/ui/BwButton.vue'
import RevealBlock from '@/components/RevealBlock.vue'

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
.bw-svc-head-row {
  margin-top: 18px;
  padding-top: 18px;
  border-top: 1px solid var(--bw-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
}

.bw-svc-hairline-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 56px;
}

.bw-svc-row {
  display: flex;
  align-items: flex-start;
  gap: 18px;
  padding-block: 30px;
  border-bottom: 1px solid var(--bw-border);
  height: 100%;
  transition: transform 260ms var(--bw-ease);

  @media (hover: hover) {
    &:hover .bw-svc-row__icon {
      transform: scale(1.08);
      background: var(--bw-primary);
      color: #fff;
    }

    &.is-teal:hover .bw-svc-row__icon {
      background: var(--bw-secondary);
    }
  }
}

.bw-svc-row__icon {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: rgba(94, 127, 73, 0.1);
  color: var(--bw-primary);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  margin-top: 2px;
  transition: transform 260ms var(--bw-ease), background 240ms ease, color 240ms ease;

  .is-teal & {
    background: rgba(64, 137, 155, 0.1);
    color: var(--bw-secondary);
  }
}

.bw-svc-row__body {
  min-width: 0;
  flex: 1;

  h2 {
    font-size: clamp(21px, 2.2vw, 25px);
    font-weight: 400;
    line-height: 1.25;
  }

  p {
    margin: 10px 0 0;
    font-size: 14.5px;
    line-height: 1.68;
    color: var(--bw-muted);
  }

  ul {
    list-style: none;
    margin: 14px 0 18px;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;

    li {
      display: flex;
      align-items: flex-start;
      gap: 9px;
      font-size: 14px;
      color: var(--bw-ink);
      line-height: 1.45;

      span {
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: var(--bw-primary);
        margin-top: 7px;
        flex-shrink: 0;
      }
    }
  }

  .is-teal & ul li span {
    background: var(--bw-secondary);
  }
}

.bw-svc-cta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
}

.bw-svc-cta__title {
  font-size: clamp(24px, 3vw, 32px);
  font-weight: 400;
}

.bw-svc-cta__actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

@media (max-width: 820px) {
  .bw-svc-hairline-grid {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .bw-svc-row {
    padding-block: 24px;
  }

  .bw-svc-cta__actions {
    width: 100%;

    :deep(.bw-btn) {
      flex: 1 1 auto;
    }
  }
}
</style>

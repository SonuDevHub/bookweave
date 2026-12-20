<template>
  <div>
    <section class="bw-page-head">
      <div class="bw-container">
        <p class="bw-eyebrow bw-eyebrow--sage">About BookWeave</p>
        <h1 style="max-width: 820px">Every book begins with an idea. We help it find its way.</h1>
        <p class="bw-lead">
          BookWeave was built around a simple belief: independent authors deserve thoughtful guidance, clear communication, and transparent royalty reporting.
        </p>
      </div>
    </section>

    <section class="bw-section">
      <div class="bw-container bw-about-grid">
        <RevealBlock>
          <p class="bw-eyebrow bw-eyebrow--sage">Our Approach</p>
          <h2 class="bw-about-title">Publishing should feel considered, not complicated.</h2>
        </RevealBlock>
        <RevealBlock :delay="1" class="bw-about-copy">
          <p>
            Writing a book takes time, effort, and imagination. Turning that manuscript into a finished digital and print publication shouldn’t bury authors in confusing decisions or opaque contracts.
          </p>
          <p>
            Our aim is to make those steps calm and clear — our team reviews every enquiry personally, creates your author account, publishes your book, and tracks every royalty entry inside your studio.
          </p>
        </RevealBlock>
      </div>
    </section>

    <section class="bw-section bw-section--cream bw-section--bordered">
      <div class="bw-container">
        <RevealBlock class="bw-about-principles-head">
          <p class="bw-eyebrow bw-eyebrow--sage">What Matters to Us</p>
          <h2 class="bw-about-title">A thoughtful process, from start to finish.</h2>
        </RevealBlock>

        <div class="bw-principles">
          <RevealBlock :delay="1">
            <article class="bw-principle">
              <Feather :size="22" :stroke-width="1.5" class="bw-principle__icon" />
              <h3>Respect the story</h3>
              <p>Every manuscript carries its own voice, purpose, and intended audience.</p>
            </article>
          </RevealBlock>

          <RevealBlock :delay="2">
            <article class="bw-principle is-teal">
              <Users :size="22" :stroke-width="1.5" class="bw-principle__icon" />
              <h3>Work with authors</h3>
              <p>Clear conversations help authors understand their choices and next steps.</p>
            </article>
          </RevealBlock>

          <RevealBlock :delay="3">
            <article class="bw-principle">
              <BookOpen :size="22" :stroke-width="1.5" class="bw-principle__icon" />
              <h3>Care about details</h3>
              <p>Readable typography, clean covers, distraction-free reading, and clear royalties.</p>
            </article>
          </RevealBlock>
        </div>
      </div>
    </section>

    <section class="bw-section bw-section--compact">
      <div class="bw-container bw-about-cta">
        <RevealBlock>
          <h2 class="bw-about-cta__title">Tell us about the book you’re writing.</h2>
          <p class="bw-muted" style="margin: 8px 0 0; font-size: 14.5px">
            Let’s discuss your manuscript and the support you may need.
          </p>
        </RevealBlock>
        <div class="bw-about-cta__actions">
          <BwButton to="/contact" variant="primary" size="lg">
            Get in touch <ArrowRight :size="15" />
          </BwButton>
          <BwButton to="/books" variant="neutral" size="lg">Explore Books</BwButton>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ArrowRight, BookOpen, Feather, Users } from 'lucide-vue-next'
import BwButton from '@/components/ui/BwButton.vue'
import RevealBlock from '@/components/RevealBlock.vue'
</script>

<style scoped lang="scss">
.bw-about-grid {
  display: grid;
  grid-template-columns: 0.9fr 1.1fr;
  gap: clamp(28px, 5vw, 68px);
  align-items: start;
}

.bw-about-title {
  font-size: clamp(26px, 3.2vw, 36px);
  font-weight: 400;
  line-height: 1.2;
}

.bw-about-copy p {
  margin: 0 0 18px;
  font-size: 15.5px;
  line-height: 1.8;
  color: var(--bw-muted);

  &:last-child { margin-bottom: 0; }
}

.bw-about-principles-head {
  max-width: 580px;
  margin-bottom: 32px;
}

.bw-principles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 32px;
}

.bw-principle {
  border-top: 1px solid rgba(94, 127, 73, 0.35);
  padding-top: 20px;

  &.is-teal {
    border-color: rgba(64, 137, 155, 0.42);
  }

  h3 {
    margin: 14px 0 8px;
    font-size: 21px;
    font-weight: 400;
  }

  p {
    margin: 0;
    color: var(--bw-muted);
    font-size: 14px;
    line-height: 1.68;
  }
}

.bw-principle__icon {
  color: var(--bw-primary);

  .is-teal & {
    color: var(--bw-secondary);
  }
}

.bw-about-cta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
}

.bw-about-cta__title {
  font-size: clamp(24px, 2.8vw, 30px);
  font-weight: 400;
}

.bw-about-cta__actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

@media (max-width: 820px) {
  .bw-about-grid,
  .bw-principles {
    grid-template-columns: 1fr;
    gap: 24px;
  }

  .bw-about-cta__actions {
    width: 100%;

    :deep(.bw-btn) {
      flex: 1 1 auto;
    }
  }
}
</style>

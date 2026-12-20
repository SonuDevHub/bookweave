<template>
  <div>
    <section class="bw-page-head">
      <div class="bw-container">
        <p class="bw-eyebrow">About BookWeave</p>
        <h1>Every book begins with an idea. We help it find its readers.</h1>
        <p class="bw-lead">
          BookWeave was built around a simple belief: independent authors deserve clear publishing tools, honest communication, and transparent royalty reporting.
        </p>
      </div>
    </section>

    <section class="bw-section">
      <div class="bw-container bw-about-grid">
        <div>
          <p class="bw-eyebrow">Our Approach</p>
          <h2 style="font-size: clamp(28px, 3.2vw, 38px); line-height: 1.14">
            Publishing should feel calm, never overwhelming.
          </h2>
        </div>
        <div class="bw-about-copy">
          <p>
            Writing a book already demands patience and craft. Turning a finished manuscript into a digital and print publication shouldn’t bury authors in confusing spreadsheets or opaque contracts.
          </p>
          <p>
            At BookWeave, authors upload their book once, review editorial feedback right in their studio, link physical bookstore listings, and track every royalty entry updated by our publishing team.
          </p>
          <div style="margin-top: 24px; display: flex; gap: 12px; flex-wrap: wrap">
            <BwButton to="/author/publish" variant="primary">Publish with Us</BwButton>
            <BwButton to="/books" variant="neutral">Explore Catalogue</BwButton>
          </div>
        </div>
      </div>
    </section>

    <section class="bw-section bw-section--cream bw-section--bordered">
      <div class="bw-container bw-principles">
        <article>
          <span class="bw-principle-icon"><Feather :size="20" /></span>
          <h3>Respect the story</h3>
          <p>Every manuscript carries its own voice, audience, and pace.</p>
        </article>
        <article>
          <span class="bw-principle-icon is-teal"><BookOpen :size="20" /></span>
          <h3>Care for craft</h3>
          <p>Readable typography, clean covers, and distraction-free online reading.</p>
        </article>
        <article>
          <span class="bw-principle-icon"><ShieldCheck :size="20" /></span>
          <h3>Clear royalties</h3>
          <p>Straightforward monthly earnings and payout statements inside Author Studio.</p>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { BookOpen, Feather, ShieldCheck } from 'lucide-vue-next'
import BwButton from '@/components/ui/BwButton.vue'
</script>

<style scoped lang="scss">
.bw-about-grid {
  display: grid;
  grid-template-columns: 0.85fr 1.15fr;
  gap: clamp(28px, 5vw, 64px);
  align-items: start;
}

.bw-about-copy p {
  margin: 0 0 18px;
  font-size: 16px;
  line-height: 1.8;
  color: var(--bw-text);
}

.bw-principles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 28px;

  article {
    padding: 28px;
    border-radius: var(--bw-radius-lg);
    background: #fff;
    border: 1px solid var(--bw-border);
    box-shadow: var(--bw-shadow-xs);
  }

  h3 {
    margin: 16px 0 8px;
    font-size: 22px;
  }

  p {
    margin: 0;
    color: var(--bw-muted);
    font-size: 14.5px;
    line-height: 1.65;
  }
}

.bw-principle-icon {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: var(--bw-primary-soft);
  color: var(--bw-primary);
  display: grid;
  place-items: center;

  &.is-teal {
    background: var(--bw-secondary-soft);
    color: var(--bw-secondary);
  }
}

@media (max-width: 820px) {
  .bw-about-grid,
  .bw-principles {
    grid-template-columns: 1fr;
    gap: 24px;
  }
}
</style>

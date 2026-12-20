<template>
  <section class="bw-not-found">
    <div class="bw-container bw-not-found__inner">
      <p class="bw-eyebrow">404 Error</p>
      <h1>This page isn’t on our shelf.</h1>
      <p class="bw-muted">
        The link you followed may have moved or the book may no longer be listed. Explore our catalogue or head back home.
      </p>
      <div class="bw-not-found__actions">
        <BwButton to="/" variant="primary" size="lg">Back to Home</BwButton>
        <BwButton to="/books" variant="neutral" size="lg">Browse Books</BwButton>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import BwButton from '@/components/ui/BwButton.vue'
</script>

<style scoped lang="scss">
.bw-not-found {
  width: 100%;
  padding-block: clamp(72px, 12vw, 140px);
  background: var(--bw-cream-subtle);
}

.bw-not-found__inner {
  text-align: center;
  max-width: 580px;

  h1 {
    font-size: clamp(32px, 4.5vw, 48px);
    font-weight: 400;
    margin-bottom: 14px;
  }

  p.bw-muted {
    margin: 0 auto 28px;
    font-size: 16px;
    line-height: 1.65;
  }
}

.bw-not-found__actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}
</style>

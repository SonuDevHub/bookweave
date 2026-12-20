<template>
  <div
    ref="elRef"
    class="bw-reveal"
    :class="[visible && 'is-visible', delay ? `bw-reveal-delay-${delay}` : '']"
  >
    <slot />
  </div>
</template>

<script setup lang="ts">
import { useReveal } from '@/composables/useReveal'

defineProps<{ delay?: 0 | 1 | 2 | 3 | 4 }>()
const { elRef, visible } = useReveal()
</script>

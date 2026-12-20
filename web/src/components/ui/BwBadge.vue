<template>
  <span class="bw-badge" :class="[`bw-badge--${tone}`, `bw-badge--${size}`]" :title="title">
    <slot />
  </span>
</template>

<script setup lang="ts">
defineOptions({ name: 'BwBadge' })

withDefaults(
  defineProps<{
    tone?: 'sage' | 'teal' | 'cream' | 'neutral' | 'success' | 'warning' | 'danger'
    size?: 'sm' | 'md'
    title?: string
  }>(),
  { tone: 'sage', size: 'md', title: '' }
)
</script>

<style scoped lang="scss">
.bw-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  max-width: 100%;
  border-radius: var(--bw-radius-pill);
  font-weight: 600;
  letter-spacing: 0.01em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: middle;
  line-height: 1;

  &--sm { padding: 4px 9px; font-size: 11px; }
  &--md { padding: 5px 11px; font-size: 12px; }

  &--sage { background: var(--bw-primary-soft); color: var(--bw-primary-hover); }
  &--teal { background: var(--bw-secondary-soft); color: var(--bw-secondary-hover); }
  &--cream { background: var(--bw-cream); color: var(--bw-ink); border: 1px solid rgba(38, 51, 41, 0.08); }
  &--neutral { background: var(--bw-surface-muted); color: var(--bw-muted); }
  &--success { background: var(--bw-success-soft); color: var(--bw-success); }
  &--warning { background: var(--bw-warning-soft); color: var(--bw-warning); }
  &--danger { background: var(--bw-danger-soft); color: var(--bw-danger); }
}
</style>

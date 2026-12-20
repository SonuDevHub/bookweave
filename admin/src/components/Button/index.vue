<template>
  <el-button
    v-bind="$attrs"
    class="bw-admin-btn"
    :class="[`bw-admin-btn--${size}`, `bw-admin-btn--${variant}`]"
    :size="elSize"
    :type="elType"
    :plain="variant === 'outline'"
    :text="variant === 'ghost'"
  >
    <slot />
  </el-button>
</template>

<script setup lang="ts">
import { computed } from 'vue'

defineOptions({ name: 'AppButton', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    size?: 'small' | 'medium' | 'default' | 'large'
    variant?: 'primary' | 'outline' | 'ghost' | 'danger' | 'neutral'
  }>(),
  { size: 'medium', variant: 'primary' }
)

const elSize = computed(() => {
  if (props.size === 'small') return 'small'
  if (props.size === 'large') return 'large'
  return 'default'
})

const elType = computed(() => {
  if (props.variant === 'danger') return 'danger'
  if (props.variant === 'neutral') return 'default'
  return 'primary'
})
</script>

<style scoped lang="scss">
.bw-admin-btn {
  border-radius: 8px;
  font-family: var(--bw-font-sans);
  font-size: 13.5px;
  font-weight: 600;
  transition: transform 0.12s ease, background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;

  &:active:not(:disabled) {
    transform: translateY(1px);
  }

  &--small {
    height: 32px;
    padding: 0 12px;
    font-size: 12.5px;
  }

  &--medium,
  &--default {
    height: 38px;
    padding: 0 18px;
  }

  &--large {
    height: 44px;
    padding: 0 24px;
    font-size: 14px;
  }

  &--primary {
    box-shadow: 0 1px 2px rgba(94, 127, 73, 0.22);
  }

  &--outline.el-button.is-plain {
    background: #fff;
    border-color: var(--bw-primary);
    color: var(--bw-primary);

    &:hover, &:focus {
      background: var(--bw-primary-soft);
      border-color: var(--bw-primary-hover);
      color: var(--bw-primary-hover);
    }
  }

  &--neutral.el-button {
    background: #fff;
    border-color: var(--bw-border);
    color: var(--bw-ink);

    &:hover, &:focus {
      background: var(--bw-cream-subtle);
      border-color: var(--bw-primary);
      color: var(--bw-primary);
    }
  }

  &--ghost.el-button.is-text {
    background: transparent;
    color: var(--bw-primary);

    &:hover { background: var(--bw-primary-soft); }
  }
}
</style>

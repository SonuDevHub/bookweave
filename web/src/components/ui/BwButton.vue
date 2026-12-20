<template>
  <RouterLink
    v-if="to"
    :to="to"
    class="bw-btn"
    :class="classes"
    v-bind="$attrs"
  >
    <slot name="icon" />
    <slot />
  </RouterLink>
  <a
    v-else-if="href"
    :href="href"
    class="bw-btn"
    :class="classes"
    v-bind="$attrs"
  >
    <slot name="icon" />
    <slot />
  </a>
  <button
    v-else
    :type="nativeType"
    class="bw-btn"
    :class="classes"
    :disabled="disabled || loading"
    v-bind="$attrs"
  >
    <span v-if="loading" class="bw-btn__spinner" aria-hidden="true" />
    <slot name="icon" v-else />
    <slot />
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

defineOptions({ name: 'BwButton', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'outline' | 'neutral' | 'ghost' | 'danger'
    size?: 'sm' | 'md' | 'lg'
    block?: boolean
    loading?: boolean
    disabled?: boolean
    nativeType?: 'button' | 'submit' | 'reset'
    to?: RouteLocationRaw
    href?: string
  }>(),
  {
    variant: 'primary',
    size: 'md',
    block: false,
    loading: false,
    disabled: false,
    nativeType: 'button',
  }
)

const classes = computed(() => [
  `bw-btn--${props.variant}`,
  `bw-btn--${props.size}`,
  { 'is-block': props.block, 'is-loading': props.loading },
])
</script>

<style scoped lang="scss">
.bw-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-radius: var(--bw-radius-pill);
  border: 1px solid transparent;
  font-family: var(--bw-font-sans);
  font-weight: 600;
  letter-spacing: 0.005em;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  text-decoration: none;
  transition: transform 220ms var(--bw-ease), background-color 200ms var(--bw-ease), border-color 200ms var(--bw-ease), color 200ms var(--bw-ease), box-shadow 220ms var(--bw-ease);

  @media (hover: hover) {
    &:hover:not(:disabled):not(.is-loading) {
      transform: translateY(-2px);
    }
  }

  &:active:not(:disabled):not(.is-loading) {
    transform: scale(0.97);
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 3px rgba(94, 127, 73, 0.24);
  }

  &:disabled,
  &.is-loading {
    opacity: 0.62;
    cursor: not-allowed;
    pointer-events: none;
  }

  &.is-block {
    width: 100%;
  }

  &--sm {
    height: 34px;
    padding: 0 13px;
    font-size: 13px;
  }

  &--md {
    height: 42px;
    padding: 0 20px;
    font-size: 13.5px;
  }

  &--lg {
    height: 46px;
    padding: 0 24px;
    font-size: 14px;
  }

  @media (max-width: 640px) {
    &--md {
      min-height: 44px;
    }
    &--lg {
      min-height: 48px;
    }
  }

  &--primary {
    background: var(--bw-primary);
    color: #fff;
    box-shadow: 0 1px 2px rgba(94, 127, 73, 0.24);

    &:hover {
      background: var(--bw-primary-hover);
      box-shadow: 0 4px 12px rgba(94, 127, 73, 0.26);
    }
  }

  &--secondary {
    background: var(--bw-secondary);
    color: #fff;
    box-shadow: 0 1px 2px rgba(64, 137, 155, 0.24);

    &:hover {
      background: var(--bw-secondary-hover);
    }
  }

  &--outline {
    background: #fff;
    border-color: var(--bw-primary);
    color: var(--bw-primary);

    &:hover {
      background: var(--bw-primary-soft);
      border-color: var(--bw-primary-hover);
      color: var(--bw-primary-hover);
    }
  }

  &--neutral {
    background: #fff;
    border-color: var(--bw-border-strong);
    color: var(--bw-ink);
    box-shadow: var(--bw-shadow-xs);

    &:hover {
      background: var(--bw-cream-subtle);
      border-color: var(--bw-primary);
      color: var(--bw-primary);
    }
  }

  &--ghost {
    background: transparent;
    color: var(--bw-ink);

    &:hover {
      background: var(--bw-surface-muted);
      color: var(--bw-primary);
    }
  }

  &--danger {
    background: var(--bw-danger-soft);
    border-color: rgba(180, 60, 60, 0.24);
    color: var(--bw-danger);

    &:hover {
      background: var(--bw-danger);
      border-color: var(--bw-danger);
      color: #fff;
    }
  }
}

.bw-btn__spinner {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid currentColor;
  border-right-color: transparent;
  animation: bw-spin 0.65s linear infinite;
}
</style>

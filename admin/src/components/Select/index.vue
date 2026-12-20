<template>
  <el-select
    v-bind="$attrs"
    :model-value="modelValue"
    class="bw-admin-select"
    :class="[`bw-admin-select--${size}`, { 'is-multi': isMultiple }]"
    :size="elSize"
    @update:model-value="$emit('update:modelValue', $event)"
    @change="$emit('change', $event)"
    @clear="onClear"
  >
    <el-option
      v-for="item in normalizedOptions"
      :key="item.key"
      :label="item.label"
      :value="item.value"
      :disabled="item.disabled"
    />
    <slot />
  </el-select>
</template>

<script setup lang="ts">
import { computed, useAttrs } from 'vue'

defineOptions({ name: 'AppSelect', inheritAttrs: false })

const attrs = useAttrs()

const isMultiple = computed(
  () => attrs.multiple !== undefined && attrs.multiple !== false && attrs.multiple !== 'false'
)

const props = withDefaults(
  defineProps<{
    modelValue?: any
    options?: Array<any>
    size?: 'small' | 'medium' | 'default' | 'large'
  }>(),
  { options: () => [], size: 'medium' }
)

const emit = defineEmits(['update:modelValue', 'change', 'clear'])

const elSize = computed(() => (props.size === 'small' ? 'small' : props.size === 'large' ? 'large' : 'default'))

const normalizedOptions = computed(() =>
  (props.options || []).map((opt, idx) => {
    if (opt !== null && typeof opt === 'object') {
      const label = opt.label ?? opt.name ?? opt.value ?? ''
      const value = opt.value ?? opt.id ?? opt.label
      return { label: String(label), value, disabled: Boolean(opt.disabled), key: String(value ?? idx) }
    }
    return { label: String(opt), value: opt, disabled: false, key: String(opt ?? idx) }
  })
)

function onClear() {
  const emptyVal = isMultiple.value ? [] : ''
  emit('clear')
  emit('update:modelValue', emptyVal)
  emit('change', emptyVal)
}
</script>

<style scoped lang="scss">
.bw-admin-select {
  width: 100%;
  font-family: var(--bw-font-sans);

  :deep(.el-select__wrapper) {
    border-radius: 8px;
    box-shadow: 0 0 0 1px var(--bw-border) inset;
    background: #fff;
    gap: 8px;
    padding: 4px 12px;
    transition: box-shadow 0.16s ease;
  }

  :deep(.el-select__wrapper:hover) {
    box-shadow: 0 0 0 1px #b6bfb0 inset;
  }

  :deep(.el-select__wrapper.is-focused) {
    box-shadow: 0 0 0 1.5px var(--bw-primary) inset, 0 0 0 3px var(--bw-primary-ring);
  }

  &--small :deep(.el-select__wrapper) { min-height: 32px; padding: 2px 10px; font-size: 13px; }
  &--medium :deep(.el-select__wrapper),
  &--default :deep(.el-select__wrapper) { min-height: 38px; padding: 4px 12px; font-size: 13.5px; }
  &--large :deep(.el-select__wrapper) { min-height: 44px; padding: 6px 14px; font-size: 14.5px; }

  &.is-multi :deep(.el-select__selection) {
    flex-wrap: nowrap;
    min-height: 24px;
    min-width: 0;
  }

  &.is-multi :deep(.el-select__selection.is-near) {
    margin-left: 0;
  }

  &.is-multi :deep(.el-select__placeholder) {
    left: 0;
    z-index: 0;
    pointer-events: none;
  }

  &.is-multi :deep(.el-select__selected-item:not(.el-select__placeholder):not(.el-select__input-wrapper):not(.el-select__collapse-item)) {
    flex: 0 1 auto;
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
  }

  &.is-multi :deep(.el-select__selected-item.el-select__collapse-item) {
    flex-shrink: 0;
  }

  &.is-multi :deep(.el-select__selected-item.el-select__input-wrapper:not(.is-hidden)) {
    min-width: 8px;
    flex: 1 1 8px;
  }

  &.is-multi :deep(.el-tag) {
    max-width: 100%;
    border-radius: 6px;
    padding: 0 8px;
  }

  &.is-multi :deep(.el-tag__content) {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &.is-multi :deep(.el-tag__close) {
    flex-shrink: 0;
  }

  &.is-multi :deep(.el-select__tags-text) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>

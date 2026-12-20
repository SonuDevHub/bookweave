<template>
  <div class="bw-tabs" role="tablist">
    <button
      v-for="tab in tabs"
      :key="tab.value"
      type="button"
      role="tab"
      :aria-selected="modelValue === tab.value"
      class="bw-tabs__item"
      :class="{ 'is-active': modelValue === tab.value }"
      @click="$emit('update:modelValue', tab.value)"
    >
      <span>{{ tab.label }}</span>
      <span v-if="tab.count !== undefined" class="bw-tabs__count bw-tabular">{{ tab.count }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
export interface BwTabItem {
  label: string
  value: string
  count?: number
}

defineOptions({ name: 'BwTabs' })

defineProps<{
  modelValue: string
  tabs: BwTabItem[]
}>()

defineEmits<{ (e: 'update:modelValue', value: string): void }>()
</script>

<style scoped lang="scss">
.bw-tabs {
  display: flex;
  align-items: center;
  gap: 6px;
  border-bottom: 1px solid var(--bw-border);
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar { display: none; }
}

.bw-tabs__item {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 12px 14px;
  border: 0;
  background: transparent;
  font-size: 14px;
  font-weight: 600;
  color: var(--bw-muted);
  white-space: nowrap;
  cursor: pointer;
  transition: color 150ms var(--bw-ease);

  &:hover {
    color: var(--bw-ink);
  }

  &.is-active {
    color: var(--bw-primary);

    &::after {
      content: '';
      position: absolute;
      left: 10px;
      right: 10px;
      bottom: -1px;
      height: 2px;
      border-radius: 2px;
      background: var(--bw-primary);
    }
  }
}

.bw-tabs__count {
  padding: 1px 7px;
  border-radius: var(--bw-radius-pill);
  font-size: 11px;
  font-weight: 600;
  background: var(--bw-surface-muted);
  color: var(--bw-muted);
}

.bw-tabs__item.is-active .bw-tabs__count {
  background: var(--bw-primary-soft);
  color: var(--bw-primary-hover);
}
</style>

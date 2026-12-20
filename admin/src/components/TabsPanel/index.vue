<template>
  <div class="bw-tabs-panel">
    <el-tabs
      :model-value="modelValue"
      class="bw-tabs-panel__tabs"
      @update:model-value="$emit('update:modelValue', $event)"
      @tab-change="$emit('tab-change', $event)"
    >
      <slot />
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'TabsPanel' })
defineProps<{ modelValue: string | number }>()
defineEmits(['update:modelValue', 'tab-change'])
</script>

<style scoped lang="scss">
.bw-tabs-panel {
  :deep(.el-tabs__header) {
    background: #fff;
    border: 1px solid var(--bw-border);
    border-radius: 8px;
    padding: 0 18px;
    margin-bottom: 16px;
    box-shadow: var(--bw-shadow-xs);
  }

  :deep(.el-tabs__nav-wrap::after) {
    display: none;
  }

  :deep(.el-tabs__item) {
    height: 46px;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--bw-muted);
  }

  :deep(.el-tabs__item.is-active) {
    color: var(--bw-primary);
  }

  :deep(.el-tabs__active-bar) {
    background: var(--bw-primary);
    height: 2.5px;
    border-radius: 2px;
  }
}
</style>

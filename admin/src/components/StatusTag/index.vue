<template>
  <span class="bw-status-tag" :class="`bw-status-tag--${status}`" :title="title || label">
    <component :is="iconComp" :size="13" class="bw-status-tag__icon" />
    <span class="bw-status-tag__label">{{ label }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { CheckCircle2, Clock, Info, XCircle } from 'lucide-vue-next'

defineOptions({ name: 'StatusTag' })

const props = defineProps<{
  status: 'positive' | 'success' | 'negative' | 'pending' | 'info'
  label: string
  title?: string
}>()

const iconComp = computed(() => {
  if (props.status === 'positive' || props.status === 'success') return CheckCircle2
  if (props.status === 'negative') return XCircle
  if (props.status === 'info') return Info
  return Clock
})
</script>

<style scoped lang="scss">
.bw-status-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  max-width: 100%;
  padding: 2px 10px;
  border-radius: 999px;
  border: 1px solid;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: middle;
  box-sizing: border-box;

  &__icon {
    flex-shrink: 0;
  }

  &__label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }

  &--positive, &--success {
    background: #eef5ee;
    border-color: #b7d3b4;
    color: #366335;
  }

  &--negative {
    background: #fef2f2;
    border-color: #fecaca;
    color: #b42318;
  }

  &--pending {
    background: #fffbeb;
    border-color: #fde68a;
    color: #9e6b1b;
  }

  &--info {
    background: #edf5f7;
    border-color: #b8dce4;
    color: #2f6c7b;
  }
}
</style>

<template>
  <el-input
    ref="elInputRef"
    v-bind="$attrs"
    class="bw-admin-input"
    :class="[`bw-admin-input--${size}`]"
    :size="elSize"
  >
    <template v-for="(_, slot) in $slots" #[slot]="scope">
      <slot :name="slot" v-bind="scope || {}" />
    </template>
  </el-input>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

defineOptions({ name: 'AppInput', inheritAttrs: false })

const props = withDefaults(
  defineProps<{ size?: 'small' | 'medium' | 'default' | 'large' }>(),
  { size: 'medium' }
)

const elInputRef = ref()
const elSize = computed(() => (props.size === 'small' ? 'small' : props.size === 'large' ? 'large' : 'default'))

defineExpose({
  focus: () => elInputRef.value?.focus(),
  blur: () => elInputRef.value?.blur(),
})
</script>

<style scoped lang="scss">
.bw-admin-input {
  width: 100%;
  font-family: var(--bw-font-sans);

  :deep(.el-input__wrapper) {
    border-radius: 8px;
    box-shadow: 0 0 0 1px var(--bw-border) inset;
    background: #fff;
    transition: box-shadow 0.16s ease;
  }

  :deep(.el-input__wrapper:hover) {
    box-shadow: 0 0 0 1px #b6bfb0 inset;
  }

  :deep(.el-input__wrapper.is-focus) {
    box-shadow: 0 0 0 1.5px var(--bw-primary) inset, 0 0 0 3px var(--bw-primary-ring);
  }

  :deep(.el-textarea__inner) {
    border-radius: 8px;
    box-shadow: 0 0 0 1px var(--bw-border) inset;
    padding: 10px 12px;
    font-family: var(--bw-font-sans);
    transition: box-shadow 0.16s ease;
  }

  :deep(.el-textarea__inner:focus) {
    box-shadow: 0 0 0 1.5px var(--bw-primary) inset, 0 0 0 3px var(--bw-primary-ring);
  }

  &--small :deep(.el-input__wrapper) { height: 32px; min-height: 32px; font-size: 13px; }
  &--medium :deep(.el-input__wrapper),
  &--default :deep(.el-input__wrapper) { height: 38px; min-height: 38px; font-size: 13.5px; }
  &--large :deep(.el-input__wrapper) { height: 44px; min-height: 44px; font-size: 14.5px; }
}
</style>

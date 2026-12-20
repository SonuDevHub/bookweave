<template>
  <el-dialog
    class="business-dialog"
    :model-value="modelValue"
    :title="title"
    :width="width"
    :close-on-click-modal="closeOnClickModal"
    v-bind="$attrs"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <slot />
    <template v-if="$slots.footer" #footer>
      <slot name="footer" />
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
defineOptions({ name: 'FormModal', inheritAttrs: false })

withDefaults(
  defineProps<{
    modelValue: boolean
    title?: string
    width?: string | number
    closeOnClickModal?: boolean
  }>(),
  { title: '', width: '520px', closeOnClickModal: false }
)

defineEmits(['update:modelValue'])
</script>

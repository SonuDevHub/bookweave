<template>
  <Teleport to="body">
    <Transition name="bw-modal">
      <div
        v-if="modelValue"
        class="bw-modal"
        role="dialog"
        aria-modal="true"
        :aria-label="title || 'Dialog'"
        @mousedown.self="onBackdrop"
      >
        <div class="bw-modal__panel" :style="{ maxWidth: width }">
          <header v-if="title || $slots.header || closable" class="bw-modal__header">
            <slot name="header">
              <div>
                <h2 v-if="title" class="bw-modal__title">{{ title }}</h2>
                <p v-if="subtitle" class="bw-modal__subtitle">{{ subtitle }}</p>
              </div>
            </slot>
            <button v-if="closable" type="button" class="bw-modal__close" aria-label="Close modal" @click="close">
              <X :size="18" />
            </button>
          </header>

          <div class="bw-modal__body">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="bw-modal__footer">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'
import { X } from 'lucide-vue-next'

defineOptions({ name: 'BwModal' })

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    title?: string
    subtitle?: string
    width?: string
    closable?: boolean
    closeOnBackdrop?: boolean
  }>(),
  {
    width: '500px',
    closable: true,
    closeOnBackdrop: true,
  }
)

const emit = defineEmits<{ (e: 'update:modelValue', value: boolean): void }>()

function close() {
  emit('update:modelValue', false)
}

function onBackdrop() {
  if (props.closeOnBackdrop) close()
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.closable) close()
}

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', onKeydown)
    } else {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKeydown)
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', onKeydown)
})
</script>

<style scoped lang="scss">
.bw-modal {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(24, 34, 27, 0.48);
  backdrop-filter: blur(4px);
}

.bw-modal__panel {
  width: 100%;
  max-height: calc(100vh - 48px);
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius-lg);
  box-shadow: var(--bw-shadow-lg);
  overflow: hidden;
}

.bw-modal__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 24px 16px;
  border-bottom: 1px solid var(--bw-border);
}

.bw-modal__title {
  font-family: var(--bw-font-serif);
  font-size: 22px;
  font-weight: 400;
  color: var(--bw-ink);
  line-height: 1.25;
}

.bw-modal__subtitle {
  margin: 4px 0 0;
  font-size: 13.5px;
  color: var(--bw-muted);
}

.bw-modal__close {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--bw-muted);
  cursor: pointer;
  flex-shrink: 0;
  transition: background 160ms ease, color 160ms ease;

  &:hover {
    background: var(--bw-cream);
    color: var(--bw-ink);
  }
}

@media (max-width: 640px) {
  .bw-modal {
    align-items: flex-end;
    padding: 0;
  }

  .bw-modal__panel {
    max-width: 100% !important;
    max-height: 88vh;
    border-radius: 16px 16px 0 0;
    border-bottom: 0;
  }

  .bw-modal__header {
    padding: 18px 20px 14px;
  }

  .bw-modal__body {
    padding: 18px 20px calc(20px + env(safe-area-inset-bottom));
  }

  .bw-modal__footer {
    padding: 12px 20px calc(14px + env(safe-area-inset-bottom));
  }
}

.bw-modal__body {
  padding: 20px 24px;
  overflow-y: auto;
}

.bw-modal__footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding: 14px 24px;
  background: var(--bw-cream-subtle);
  border-top: 1px solid var(--bw-border);
}
</style>

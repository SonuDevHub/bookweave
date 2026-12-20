<template>
  <div class="bw-field" :class="{ 'has-error': Boolean(error), 'is-disabled': disabled }">
    <label v-if="label" :for="inputId" class="bw-field__label">
      {{ label }}
      <span v-if="required" class="bw-field__req" aria-hidden="true">*</span>
    </label>

    <textarea
      v-if="type === 'textarea'"
      :id="inputId"
      :value="modelValue"
      :rows="rows"
      :placeholder="placeholder"
      :disabled="disabled"
      :readonly="readonly"
      :maxlength="maxlength"
      :required="required"
      class="bw-field__textarea"
      v-bind="$attrs"
      @input="onInput"
      @blur="$emit('blur', $event)"
      @focus="$emit('focus', $event)"
    />

    <div v-else class="bw-field__control" :class="`bw-field__control--${size}`">
      <span v-if="$slots.prefix" class="bw-field__adorn bw-field__adorn--left">
        <slot name="prefix" />
      </span>

      <input
        :id="inputId"
        :type="computedType"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly"
        :maxlength="maxlength"
        :min="min"
        :max="max"
        :step="step"
        :required="required"
        :autocomplete="autocomplete"
        class="bw-field__input"
        v-bind="$attrs"
        @input="onInput"
        @blur="$emit('blur', $event)"
        @focus="$emit('focus', $event)"
        @keydown.enter="$emit('enter', $event)"
      />

      <button
        v-if="type === 'password' && showPassword"
        type="button"
        class="bw-field__toggle"
        :aria-label="revealed ? 'Hide password' : 'Show password'"
        @click="revealed = !revealed"
      >
        <EyeOff v-if="revealed" :size="15" />
        <Eye v-else :size="15" />
      </button>
      <button
        v-else-if="clearable && modelValue"
        type="button"
        class="bw-field__toggle"
        aria-label="Clear input"
        @click="clear"
      >
        <X :size="14" />
      </button>
      <span v-else-if="$slots.suffix" class="bw-field__adorn bw-field__adorn--right">
        <slot name="suffix" />
      </span>
    </div>

    <p v-if="error" class="bw-field__error" role="alert">{{ error }}</p>
    <p v-else-if="hint" class="bw-field__hint">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { Eye, EyeOff, X } from 'lucide-vue-next'

defineOptions({ name: 'BwInput', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: string | number
    type?: string
    label?: string
    placeholder?: string
    error?: string
    hint?: string
    rows?: number
    size?: 'sm' | 'md' | 'lg'
    disabled?: boolean
    readonly?: boolean
    required?: boolean
    clearable?: boolean
    showPassword?: boolean
    maxlength?: number
    min?: number | string
    max?: number | string
    step?: number | string
    autocomplete?: string
    id?: string
  }>(),
  {
    modelValue: '',
    type: 'text',
    rows: 4,
    size: 'md',
    disabled: false,
    readonly: false,
    required: false,
    clearable: false,
    showPassword: false,
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'blur', event: FocusEvent): void
  (e: 'focus', event: FocusEvent): void
  (e: 'enter', event: KeyboardEvent): void
  (e: 'clear'): void
}>()

const generatedId = useId()
const inputId = computed(() => props.id || generatedId)
const revealed = ref(false)

const computedType = computed(() => {
  if (props.type === 'password' && props.showPassword) {
    return revealed.value ? 'text' : 'password'
  }
  return props.type
})

function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement | HTMLTextAreaElement).value)
}

function clear() {
  emit('update:modelValue', '')
  emit('clear')
}
</script>

<style scoped lang="scss">
.bw-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}

.bw-field__label {
  font-size: 13px;
  font-weight: 600;
  color: var(--bw-ink);
  line-height: 1.3;
}

.bw-field__req {
  color: var(--bw-danger);
  margin-left: 2px;
}

.bw-field__control {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  background: #fff;
  border: 1px solid var(--bw-border-strong);
  border-radius: var(--bw-radius-sm);
  padding-inline: 12px;
  transition: border-color 150ms var(--bw-ease), box-shadow 150ms var(--bw-ease);

  &:hover:not(.is-disabled) {
    border-color: #aeb6a6;
  }

  &:focus-within {
    border-color: var(--bw-primary);
    box-shadow: 0 0 0 3px rgba(94, 127, 73, 0.14);
  }

  &--sm { height: 36px; }
  &--md { height: 44px; }
  &--lg { height: 48px; }
}

.bw-field__input {
  flex: 1;
  min-width: 0;
  width: 100%;
  height: 100%;
  border: 0;
  outline: none;
  background: transparent;
  font-size: 14px;
  color: var(--bw-ink);

  &::placeholder {
    color: #8c958d;
  }

  &:disabled {
    cursor: not-allowed;
    color: var(--bw-muted);
  }
  @media (max-width: 640px) {
    font-size: 16px;
  }
}

.bw-field__textarea {
  width: 100%;
  border: 1px solid var(--bw-border-strong);
  border-radius: var(--bw-radius-sm);
  padding: 10px 12px;
  background: #fff;
  font-size: 14px;
  line-height: 1.55;
  color: var(--bw-ink);
  resize: vertical;
  outline: none;
  transition: border-color 150ms var(--bw-ease), box-shadow 150ms var(--bw-ease);

  &::placeholder {
    color: #8c958d;
  }

  &:focus {
    border-color: var(--bw-primary);
    box-shadow: 0 0 0 3px rgba(94, 127, 73, 0.14);
  }

  &:disabled {
    background: var(--bw-surface-muted);
    color: var(--bw-muted);
    cursor: not-allowed;
  }
}

.bw-field__adorn {
  display: inline-flex;
  align-items: center;
  color: var(--bw-muted);
  flex-shrink: 0;
}

.bw-field__toggle {
  display: inline-grid;
  place-items: center;
  border: 0;
  background: transparent;
  padding: 4px;
  color: var(--bw-muted);
  border-radius: 5px;
  cursor: pointer;

  &:hover {
    color: var(--bw-ink);
    background: var(--bw-surface-muted);
  }
}

.bw-field.is-disabled .bw-field__control {
  background: var(--bw-surface-muted);
  opacity: 0.78;
}

.bw-field.has-error .bw-field__control,
.bw-field.has-error .bw-field__textarea {
  border-color: var(--bw-danger);

  &:focus-within,
  &:focus {
    box-shadow: 0 0 0 3px rgba(180, 60, 60, 0.12);
  }
}

.bw-field__error {
  margin: 0;
  font-size: 12px;
  color: var(--bw-danger);
  font-weight: 500;
}

.bw-field__hint {
  margin: 0;
  font-size: 12px;
  color: var(--bw-muted);
}
</style>

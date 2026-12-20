<template>
  <div ref="rootRef" class="bw-select" :class="{ 'is-open': open, 'is-disabled': disabled, 'has-error': Boolean(error) }">
    <label v-if="label" class="bw-select__label">
      {{ label }}
      <span v-if="required" class="bw-select__req">*</span>
    </label>

    <button
      type="button"
      class="bw-select__trigger"
      :class="`bw-select__trigger--${size}`"
      :disabled="disabled"
      :aria-expanded="open"
      aria-haspopup="listbox"
      @click="toggle"
      @keydown.escape="open = false"
    >
      <span v-if="multiple && selectedOptions.length === 0" class="bw-select__value is-placeholder">
        {{ placeholder }}
      </span>
      <span v-else-if="multiple" class="bw-select__tags" :title="allSelectedLabels">
        <span
          v-for="opt in visibleSelectedOptions"
          :key="String(opt.value)"
          class="bw-select__tag"
        >
          <span class="bw-select__tag-text">{{ opt.label }}</span>
          <span
            v-if="!disabled"
            role="button"
            tabindex="-1"
            class="bw-select__tag-remove"
            :aria-label="`Remove ${opt.label}`"
            @click.stop="selectValue(opt.value)"
          >
            <X :size="11" />
          </span>
        </span>
        <span
          v-if="hiddenSelectedCount > 0"
          class="bw-select__tag bw-select__tag--more"
          :title="hiddenSelectedLabels"
        >
          +{{ hiddenSelectedCount }}
        </span>
      </span>
      <span v-else class="bw-select__value" :class="{ 'is-placeholder': !selectedOption }">
        {{ selectedOption ? selectedOption.label : placeholder }}
      </span>
      <span class="bw-select__icons">
        <span
          v-if="clearable && hasValue && !disabled"
          role="button"
          tabindex="-1"
          class="bw-select__clear"
          aria-label="Clear selection"
          @click.stop="clearValue"
        >
          <X :size="13" />
        </span>
        <ChevronDown :size="15" class="bw-select__chevron" />
      </span>
    </button>

    <Transition name="bw-pop">
      <div v-if="open" class="bw-select__dropdown">
        <div v-if="searchable" class="bw-select__search" @click.stop>
          <input
            v-model="searchQuery"
            type="text"
            class="bw-select__search-input"
            placeholder="Search..."
            @keydown.escape="open = false"
          />
        </div>
        <ul class="bw-select__menu" role="listbox" :aria-multiselectable="multiple">
          <li v-if="filteredOptions.length === 0" class="bw-select__empty">No options</li>
          <li
            v-for="opt in filteredOptions"
            :key="String(opt.value)"
            role="option"
            :aria-selected="isSelected(opt.value)"
            class="bw-select__option"
            :class="{ 'is-selected': isSelected(opt.value) }"
            @click="selectValue(opt.value)"
          >
            <span>{{ opt.label }}</span>
            <Check v-if="isSelected(opt.value)" :size="14" />
          </li>
        </ul>
      </div>
    </Transition>

    <p v-if="error" class="bw-select__error">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Check, ChevronDown, X } from 'lucide-vue-next'

export interface BwSelectOption {
  label: string
  value: string | number
}

defineOptions({ name: 'BwSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: string | number | Array<string | number>
    options: BwSelectOption[]
    label?: string
    placeholder?: string
    error?: string
    size?: 'sm' | 'md' | 'lg'
    clearable?: boolean
    disabled?: boolean
    required?: boolean
    multiple?: boolean
    searchable?: boolean
    collapseTags?: boolean
    maxCollapseTags?: number
  }>(),
  {
    modelValue: '',
    placeholder: 'Select option',
    size: 'md',
    clearable: false,
    disabled: false,
    required: false,
    multiple: false,
    searchable: false,
    collapseTags: true,
    maxCollapseTags: 1,
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: any): void
  (e: 'change', value: any): void
}>()

const open = ref(false)
const searchQuery = ref('')
const rootRef = ref<HTMLElement | null>(null)

const selectedValues = computed<Array<string | number>>(() => {
  if (!props.multiple) return []
  return Array.isArray(props.modelValue) ? props.modelValue : []
})

const selectedOption = computed(() =>
  props.multiple
    ? undefined
    : props.options.find((o) => String(o.value) === String(props.modelValue))
)

const selectedOptions = computed(() =>
  props.multiple
    ? selectedValues.value.map(
        (val) => props.options.find((o) => String(o.value) === String(val)) || { label: String(val), value: val }
      )
    : []
)

const visibleSelectedOptions = computed(() => {
  if (!props.collapseTags) return selectedOptions.value
  return selectedOptions.value.slice(0, Math.max(1, props.maxCollapseTags))
})

const hiddenSelectedCount = computed(() => {
  if (!props.collapseTags) return 0
  return Math.max(0, selectedOptions.value.length - Math.max(1, props.maxCollapseTags))
})

const allSelectedLabels = computed(() => selectedOptions.value.map((o) => o.label).join(', '))
const hiddenSelectedLabels = computed(() =>
  selectedOptions.value
    .slice(Math.max(1, props.maxCollapseTags))
    .map((o) => o.label)
    .join(', ')
)

const hasValue = computed(() =>
  props.multiple ? selectedValues.value.length > 0 : Boolean(selectedOption.value)
)

const filteredOptions = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return props.options
  return props.options.filter((o) => o.label.toLowerCase().includes(q))
})

function isSelected(val: string | number): boolean {
  if (props.multiple) return selectedValues.value.some((v) => String(v) === String(val))
  return String(val) === String(props.modelValue)
}

function toggle() {
  if (props.disabled) return
  open.value = !open.value
  if (!open.value) searchQuery.value = ''
}

function selectValue(val: string | number) {
  if (props.multiple) {
    const exists = selectedValues.value.some((v) => String(v) === String(val))
    const next = exists
      ? selectedValues.value.filter((v) => String(v) !== String(val))
      : [...selectedValues.value, val]
    emit('update:modelValue', next)
    emit('change', next)
    return
  }
  emit('update:modelValue', val)
  emit('change', val)
  open.value = false
  searchQuery.value = ''
}

function clearValue() {
  const emptyVal = props.multiple ? [] : ''
  emit('update:modelValue', emptyVal)
  emit('change', emptyVal)
  open.value = false
  searchQuery.value = ''
}

function onOutsideClick(e: MouseEvent) {
  if (open.value && rootRef.value && !rootRef.value.contains(e.target as Node)) {
    open.value = false
    searchQuery.value = ''
  }
}

onMounted(() => document.addEventListener('mousedown', onOutsideClick))
onBeforeUnmount(() => document.removeEventListener('mousedown', onOutsideClick))
</script>

<style scoped lang="scss">
.bw-select {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}

.bw-select__label {
  font-size: 13px;
  font-weight: 600;
  color: var(--bw-ink);
}

.bw-select__req {
  color: var(--bw-danger);
  margin-left: 2px;
}

.bw-select__trigger {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-inline: 12px;
  background: #fff;
  border: 1px solid var(--bw-border-strong);
  border-radius: var(--bw-radius-sm);
  color: var(--bw-ink);
  font-size: 14px;
  cursor: pointer;
  text-align: left;
  transition: border-color 150ms var(--bw-ease), box-shadow 150ms var(--bw-ease);

  &--sm { height: 34px; font-size: 13px; }
  &--md { height: 42px; }
  &--lg { height: 46px; }

  &:hover:not(:disabled) {
    border-color: #aeb6a6;
  }

  &:focus-visible {
    outline: none;
    border-color: var(--bw-primary);
    box-shadow: 0 0 0 3px rgba(94, 127, 73, 0.14);
  }

  &:disabled {
    background: var(--bw-surface-muted);
    color: var(--bw-muted);
    cursor: not-allowed;
  }
}

.bw-select.is-open .bw-select__trigger {
  border-color: var(--bw-primary);
  box-shadow: 0 0 0 3px rgba(94, 127, 73, 0.14);
}

.bw-select.has-error .bw-select__trigger {
  border-color: var(--bw-danger);
}

.bw-select__value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &.is-placeholder {
    color: #8c958d;
  }
}

.bw-select__tags {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  flex: 1;
  overflow: hidden;
  flex-wrap: nowrap;
}

.bw-select__tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  max-width: 100%;
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--bw-primary-soft);
  border: 1px solid rgba(94, 127, 73, 0.25);
  color: var(--bw-primary-hover);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.4;
}

.bw-select__tag-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bw-select__tag-remove {
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  padding: 1px;
  border-radius: 3px;
  color: var(--bw-primary);

  &:hover {
    background: rgba(94, 127, 73, 0.16);
  }
}

.bw-select__tag--more {
  flex-shrink: 0;
  background: var(--bw-cream-subtle);
  border-color: var(--bw-border-strong);
  color: var(--bw-ink);
}

.bw-select__icons {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--bw-muted);
  flex-shrink: 0;
}

.bw-select__clear {
  display: inline-grid;
  place-items: center;
  padding: 2px;
  border-radius: 4px;

  &:hover {
    background: var(--bw-surface-muted);
    color: var(--bw-ink);
  }
}

.bw-select__chevron {
  transition: transform 160ms var(--bw-ease);
}

.bw-select.is-open .bw-select__chevron {
  transform: rotate(180deg);
}

.bw-select__dropdown {
  position: absolute;
  top: calc(100% + 5px);
  left: 0;
  right: 0;
  z-index: 80;
  background: #fff;
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius);
  box-shadow: var(--bw-shadow-md);
  overflow: hidden;
}

.bw-select__search {
  padding: 8px 8px 4px;
  border-bottom: 1px solid var(--bw-border);
}

.bw-select__search-input {
  width: 100%;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--bw-border-strong);
  border-radius: 6px;
  font-size: 13px;
  color: var(--bw-ink);
  outline: none;

  &:focus {
    border-color: var(--bw-primary);
    box-shadow: 0 0 0 2px rgba(94, 127, 73, 0.12);
  }
}

.bw-select__menu {
  margin: 0;
  padding: 6px;
  list-style: none;
  max-height: 240px;
  overflow-y: auto;
}

.bw-select__option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 6px;
  font-size: 13.5px;
  color: var(--bw-text);
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;

  &:hover {
    background: var(--bw-cream-subtle);
    color: var(--bw-ink);
  }

  &.is-selected {
    background: var(--bw-primary-soft);
    color: var(--bw-primary-hover);
    font-weight: 600;
  }
}

.bw-select__empty {
  padding: 10px;
  font-size: 13px;
  color: var(--bw-muted);
  text-align: center;
}

.bw-select__error {
  margin: 0;
  font-size: 12px;
  color: var(--bw-danger);
  font-weight: 500;
}
</style>

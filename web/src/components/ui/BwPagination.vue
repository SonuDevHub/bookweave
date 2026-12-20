<template>
  <nav v-if="totalPages > 1" class="bw-pager" aria-label="Pagination">
    <button
      type="button"
      class="bw-pager__btn"
      :disabled="currentPage <= 1"
      aria-label="Previous page"
      @click="go(currentPage - 1)"
    >
      <ChevronLeft :size="15" />
    </button>

    <button
      v-for="p in pages"
      :key="p"
      type="button"
      class="bw-pager__btn bw-tabular"
      :class="{ 'is-active': p === currentPage }"
      :aria-current="p === currentPage ? 'page' : undefined"
      @click="go(p)"
    >
      {{ p }}
    </button>

    <button
      type="button"
      class="bw-pager__btn"
      :disabled="currentPage >= totalPages"
      aria-label="Next page"
      @click="go(currentPage + 1)"
    >
      <ChevronRight :size="15" />
    </button>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

defineOptions({ name: 'BwPagination' })

const props = defineProps<{
  currentPage: number
  pageSize: number
  total: number
}>()

const emit = defineEmits<{ (e: 'change', page: number): void }>()

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))

const pages = computed(() => {
  const maxShown = 5
  let start = Math.max(1, props.currentPage - 2)
  const end = Math.min(totalPages.value, start + maxShown - 1)
  if (end - start + 1 < maxShown) start = Math.max(1, end - maxShown + 1)
  const arr: number[] = []
  for (let i = start; i <= end; i += 1) arr.push(i)
  return arr
})

function go(p: number) {
  if (p < 1 || p > totalPages.value || p === props.currentPage) return
  emit('change', p)
}
</script>

<style scoped lang="scss">
.bw-pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.bw-pager__btn {
  min-width: 36px;
  height: 36px;
  padding: 0 10px;
  border-radius: var(--bw-radius-sm);
  border: 1px solid var(--bw-border);
  background: #fff;
  color: var(--bw-ink);
  font-size: 13.5px;
  font-weight: 600;
  display: inline-grid;
  place-items: center;
  cursor: pointer;
  transition: all 150ms var(--bw-ease);

  &:hover:not(:disabled):not(.is-active) {
    border-color: var(--bw-primary);
    color: var(--bw-primary);
    background: var(--bw-primary-soft);
  }

  &.is-active {
    background: var(--bw-primary);
    border-color: var(--bw-primary);
    color: #fff;
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}
</style>

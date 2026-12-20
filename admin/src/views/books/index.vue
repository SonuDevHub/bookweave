<template>
  <PageShell>
    <div class="filter-bar-oneline">
      <AppInput v-model="listQuery.search" class="filter-search" placeholder="Search title, author, ISBN..." clearable @input="handleSearch">
        <template #prefix><Search :size="15" /></template>
      </AppInput>
      <AppSelect v-model="listQuery.genre" class="filter-select" placeholder="Genre" :options="genreOptions" filterable clearable @change="handleFilter" />
      <AppSelect v-model="listQuery.publishingStatus" class="filter-select" placeholder="Status" :options="statusOptions" clearable @change="handleFilter" />
      <RouterLink v-if="auth.can('books', 'create')" to="/books/create" class="filter-btn-link">
        <AppButton variant="primary" class="filter-btn-add">
          <Plus :size="15" style="margin-right: 5px" /> Add Book
        </AppButton>
      </RouterLink>
    </div>

    <DataTable
      :data="list"
      :columns="columns"
      :loading="loading"
      :current-page="listQuery.page"
      :page-size="listQuery.limit"
      :total="total"
      @current-change="(p: number) => { listQuery.page = p; fetchList() }"
      @size-change="(s: number) => { listQuery.limit = s; listQuery.page = 1; fetchList() }"
    >
      <template #cover="{ row }">
        <div style="display: flex; align-items: center; justify-content: center">
          <img v-if="row.coverImage?.url" :src="row.coverImage.url" :alt="row.title" style="width: 30px; height: 44px; object-fit: cover; border-radius: 3px; border: 1px solid var(--bw-border)" />
          <span v-else class="bw-muted" style="font-size: 12px">—</span>
        </div>
      </template>
      <template #title="{ row }">
        <span class="bw-cell-ellipsis" :title="row.title || 'NA'" style="font-weight: 600; color: var(--bw-ink)">{{ row.title || 'NA' }}</span>
      </template>
      <template #genres="{ row }">
        <div class="bw-genres-cell" :title="formatGenres(row).join(', ') || 'NA'">
          <span class="bw-genres-cell__first">{{ formatGenres(row)[0] || '—' }}</span>
          <span v-if="formatGenres(row).length > 1" class="bw-genres-cell__more">+{{ formatGenres(row).length - 1 }}</span>
        </div>
      </template>
      <template #price="{ row }">
        <span class="bw-tabular">{{ row.isFree ? 'Free' : formatMoney(row.priceMinor) }}</span>
      </template>
      <template #pdf="{ row }">
        <StatusTag :status="row.ebookFile?.key ? 'info' : 'pending'" :label="row.ebookFile?.key ? `${row.ebookFile.pageCount || ''}p PDF` : 'None'" />
      </template>
      <template #status="{ row }">
        <StatusTag :status="mapStatus(row.publishingStatus)" :label="(row.publishingStatus || 'draft').replace(/_/g, ' ')" />
      </template>
      <template #actions="{ row }">
        <div class="actions-group">
          <RouterLink v-if="auth.can('books', 'edit')" :to="`/books/edit/${row._id}`" title="Edit">
            <AppButton size="small" variant="primary" class="table-icon-btn"><Pencil :size="14" /></AppButton>
          </RouterLink>
          <RouterLink :to="`/books/view/${row._id}`" title="View">
            <AppButton size="small" variant="outline" class="table-icon-btn"><Eye :size="14" /></AppButton>
          </RouterLink>
          <AppButton v-if="auth.can('books', 'delete')" size="small" variant="danger" class="table-icon-btn" title="Delete" @click="removeRow(row)">
            <Trash2 :size="14" />
          </AppButton>
        </div>
      </template>
    </DataTable>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-vue-next'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminApi, formatMoney } from '@/api/client'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import DataTable from '@/components/DataTable/index.vue'
import AppInput from '@/components/Input/index.vue'
import AppSelect from '@/components/Select/index.vue'
import AppButton from '@/components/Button/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'

defineOptions({ name: 'BooksIndex' })

const auth = useAdminAuthStore()
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
let timer: number | undefined

const listQuery = reactive({ page: 1, limit: 7, search: '', genre: '', publishingStatus: '' })
const genreOptions = ref<string[]>([])

const statusOptions = [
  { label: 'Submitted', value: 'submitted' },
  { label: 'Under Review', value: 'under_review' },
  { label: 'Changes Requested', value: 'changes_requested' },
  { label: 'Published', value: 'published' },
  { label: 'Draft', value: 'draft' },
  { label: 'Archived', value: 'archived' },
]

const columns = [
  { label: 'Cover', slot: 'cover', width: 76, align: 'center' as const, showOverflowTooltip: false },
  { label: 'Book', slot: 'title', minWidth: 190 },
  { label: 'Genres', slot: 'genres', width: 165, align: 'center' as const, showOverflowTooltip: false },
  { label: 'Author', prop: 'author', minWidth: 140, showOverflowTooltip: true },
  { label: 'Price', slot: 'price', width: 110, align: 'center' as const },
  { label: 'eBook', slot: 'pdf', width: 125, align: 'center' as const },
  { label: 'Status', slot: 'status', width: 185, align: 'center' as const },
  { label: 'Action', slot: 'actions', width: 130, align: 'center' as const },
]

function formatGenres(row: any): string[] {
  if (Array.isArray(row?.genres) && row.genres.length) return row.genres.filter(Boolean)
  if (row?.genre) return [String(row.genre)]
  return []
}

function mapStatus(s: string) {
  if (s === 'published' || s === 'approved') return 'positive'
  if (s === 'rejected' || s === 'changes_requested') return 'negative'
  if (s === 'submitted' || s === 'under_review') return 'info'
  return 'pending'
}

function handleSearch() {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => { listQuery.page = 1; fetchList() }, 300)
}

function handleFilter() {
  listQuery.page = 1
  fetchList()
}

async function fetchList() {
  loading.value = true
  try {
    const params = new URLSearchParams({ page: String(listQuery.page), limit: String(listQuery.limit) })
    if (listQuery.search.trim()) params.set('search', listQuery.search.trim())
    if (listQuery.genre) params.set('genre', listQuery.genre)
    if (listQuery.publishingStatus) params.set('status', listQuery.publishingStatus)
    const res = await adminApi<{ data: any[]; totalCount: number }>(`/books?${params.toString()}`)
    list.value = res.data || []
    total.value = res.totalCount || 0
  } catch (err: any) {
    ElMessage.error(err?.message || 'Unable to load books')
  } finally {
    loading.value = false
  }
}

async function removeRow(row: any) {
  try {
    await ElMessageBox.confirm(`Delete "${row.title}" permanently?`, 'Confirm Delete', { type: 'warning' })
    await adminApi(`/books/${row._id}`, { method: 'DELETE' })
    ElMessage.success('Book deleted')
    fetchList()
  } catch { /* cancelled */ }
}

async function loadGenreOptions() {
  try {
    const res = await adminApi<{ data: string[] }>('/books/genre-options')
    genreOptions.value = res.data || []
  } catch { /* non-blocking */ }
}

onMounted(() => {
  loadGenreOptions()
  fetchList()
})
</script>

<style scoped lang="scss">
.bw-genres-cell {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;

  &__first {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__more {
    flex-shrink: 0;
    padding: 1px 6px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--bw-ink-muted);
    background: var(--bw-cream-subtle);
    border: 1px solid var(--bw-border);
  }
}
</style>

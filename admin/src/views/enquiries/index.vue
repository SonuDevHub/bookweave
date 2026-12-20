<template>
  <PageShell>
    <div class="filter-bar-oneline">
      <AppInput v-model="listQuery.search" class="filter-search" placeholder="Search author, email, phone, or book title..." clearable @input="handleSearch">
        <template #prefix><Search :size="15" /></template>
      </AppInput>
      <AppSelect v-model="listQuery.status" class="filter-select" placeholder="Status" :options="statusOptions" clearable @change="handleFilter" />
      <AppButton v-if="auth.can('enquiries', 'export')" variant="outline" @click="exportCsv">
        <Download :size="15" style="margin-right: 5px" /> Export CSV
      </AppButton>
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
      <template #author="{ row }">
        <span class="bw-cell-ellipsis" :title="row.authorName || 'NA'" style="font-weight: 600; color: var(--bw-ink)">{{ row.authorName || 'NA' }}</span>
      </template>
      <template #email="{ row }">
        <span class="bw-cell-ellipsis bw-muted" :title="row.email || 'NA'">{{ row.email || 'NA' }}</span>
      </template>
      <template #book="{ row }">
        <span class="bw-cell-ellipsis" :title="row.bookTitle || 'NA'" style="font-weight: 500">{{ row.bookTitle || 'NA' }}</span>
      </template>
      <template #status="{ row }">
        <StatusTag :status="mapStatus(row.status)" :label="(row.status || 'new').replace(/_/g, ' ')" />
      </template>
      <template #createdAt="{ row }">
        <span class="bw-tabular bw-muted" style="font-size: 12.5px">{{ formatDate(row.createdAt) }}</span>
      </template>
      <template #actions="{ row }">
        <div class="actions-group">
          <RouterLink :to="`/enquiries/view/${row._id}`" title="View Enquiry">
            <AppButton size="small" variant="outline" class="table-icon-btn"><Eye :size="14" /></AppButton>
          </RouterLink>
          <AppButton v-if="auth.can('enquiries', 'delete')" size="small" variant="danger" class="table-icon-btn" title="Delete" @click="removeRow(row)">
            <Trash2 :size="14" />
          </AppButton>
        </div>
      </template>
    </DataTable>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Download, Eye, Search, Trash2 } from 'lucide-vue-next'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminApi, formatDate } from '@/api/client'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import DataTable from '@/components/DataTable/index.vue'
import AppInput from '@/components/Input/index.vue'
import AppSelect from '@/components/Select/index.vue'
import AppButton from '@/components/Button/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'

defineOptions({ name: 'EnquiriesIndex' })

const auth = useAdminAuthStore()
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
let timer: number | undefined

const listQuery = reactive({ page: 1, limit: 10, search: '', status: '' })

const statusOptions = [
  { label: 'New', value: 'new' },
  { label: 'Contacted', value: 'contacted' },
  { label: 'In Discussion', value: 'in_discussion' },
  { label: 'Closed', value: 'closed' },
]

const columns = [
  { label: 'Author', slot: 'author', minWidth: 150, align: 'center' as const },
  { label: 'Email', slot: 'email', minWidth: 185, align: 'center' as const },
  { label: 'Book Title', slot: 'book', minWidth: 165, align: 'center' as const },
  { label: 'Stage', prop: 'manuscriptStatus', width: 130, align: 'center' as const },
  { label: 'Status', slot: 'status', width: 150, align: 'center' as const },
  { label: 'Received', slot: 'createdAt', width: 120, align: 'center' as const },
  { label: 'Action', slot: 'actions', width: 100, align: 'center' as const },
]

function mapStatus(s: string) {
  if (s === 'closed') return 'positive'
  if (s === 'new') return 'info'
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
    const qs = new URLSearchParams({ page: String(listQuery.page), limit: String(listQuery.limit) })
    if (listQuery.search) qs.set('search', listQuery.search)
    if (listQuery.status) qs.set('status', listQuery.status)
    const res = await adminApi<{ data: any[]; totalCount: number }>(`/enquiries?${qs.toString()}`)
    list.value = res.data || []
    total.value = res.totalCount ?? list.value.length
  } catch (err: any) {
    ElMessage.error(err?.message || 'Failed to load enquiries')
  } finally {
    loading.value = false
  }
}

async function exportCsv() {
  try {
    const qs = listQuery.status ? `?status=${encodeURIComponent(listQuery.status)}` : ''
    const res = await fetch(`/admin/api/enquiries/export${qs}`, { credentials: 'include' })
    if (!res.ok) throw new Error('Unable to export CSV')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'bookweave-enquiries.csv'
    a.click()
    URL.revokeObjectURL(url)
  } catch (err: any) {
    ElMessage.error(err?.message || 'CSV export failed')
  }
}

async function removeRow(row: any) {
  try {
    await ElMessageBox.confirm(`Delete enquiry from "${row.authorName}"?`, 'Confirm Delete', {
      type: 'warning',
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
    })
    await adminApi(`/enquiries/${row._id}`, { method: 'DELETE' })
    ElMessage.success('Enquiry deleted')
    await fetchList()
  } catch (err: any) {
    if (err !== 'cancel' && err?.message) ElMessage.error(err.message)
  }
}

onMounted(fetchList)
</script>

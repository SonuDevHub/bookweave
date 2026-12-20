<template>
  <PageShell>
    <div class="filter-bar-oneline">
      <AppInput v-model="listQuery.search" class="filter-search" placeholder="Search subscriber email..." clearable @input="handleSearch">
        <template #prefix><Search :size="15" /></template>
      </AppInput>
      <AppButton v-if="auth.can('newsletter', 'export')" variant="outline" @click="exportCsv">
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
      <template #email="{ row }">
        <span style="font-weight: 500; color: var(--bw-ink)">{{ row.email }}</span>
      </template>
      <template #status="{ row }">
        <StatusTag :status="row.isActive !== false ? 'positive' : 'negative'" :label="row.isActive !== false ? 'Active' : 'Unsubscribed'" />
      </template>
      <template #date="{ row }">
        <span class="bw-tabular bw-muted" style="font-size: 12.5px">{{ formatDate(row.createdAt) }}</span>
      </template>
      <template #actions="{ row }">
        <div class="actions-group">
          <AppButton v-if="auth.can('newsletter', 'delete')" size="small" variant="danger" class="table-icon-btn" title="Remove" @click="removeRow(row)">
            <Trash2 :size="14" />
          </AppButton>
        </div>
      </template>
    </DataTable>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Download, Search, Trash2 } from 'lucide-vue-next'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminApi, formatDate } from '@/api/client'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import DataTable from '@/components/DataTable/index.vue'
import AppInput from '@/components/Input/index.vue'
import AppButton from '@/components/Button/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'

defineOptions({ name: 'NewsletterIndex' })

const auth = useAdminAuthStore()
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
let timer: number | undefined

const listQuery = reactive({ page: 1, limit: 20, search: '' })

const columns = [
  { label: 'Email Address', slot: 'email', minWidth: 240 },
  { label: 'Locale', prop: 'locale', width: 95, align: 'center' as const },
  { label: 'Source', prop: 'source', width: 130, align: 'center' as const },
  { label: 'Status', slot: 'status', width: 145, align: 'center' as const },
  { label: 'Subscribed', slot: 'date', width: 130, align: 'center' as const },
  { label: 'Action', slot: 'actions', width: 85, align: 'center' as const },
]

function handleSearch() {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => { listQuery.page = 1; fetchList() }, 300)
}

async function fetchList() {
  loading.value = true
  try {
    const qs = new URLSearchParams({ page: String(listQuery.page), limit: String(listQuery.limit) })
    if (listQuery.search) qs.set('search', listQuery.search)
    const res = await adminApi<{ data: any[]; totalCount: number }>(`/newsletter?${qs.toString()}`)
    list.value = res.data || []
    total.value = res.totalCount ?? list.value.length
  } catch (err: any) {
    ElMessage.error(err?.message || 'Failed to load subscribers')
  } finally {
    loading.value = false
  }
}

async function exportCsv() {
  try {
    const res = await fetch('/admin/api/newsletter/export', { credentials: 'include' })
    if (!res.ok) throw new Error('Unable to export subscribers')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'bookweave-newsletter.csv'
    a.click()
    URL.revokeObjectURL(url)
  } catch (err: any) {
    ElMessage.error(err?.message || 'Export failed')
  }
}

async function removeRow(row: any) {
  try {
    await ElMessageBox.confirm(`Remove "${row.email}" from newsletter?`, 'Confirm Delete', {
      type: 'warning',
      confirmButtonText: 'Remove',
      cancelButtonText: 'Cancel',
    })
    await adminApi(`/newsletter/${row._id}`, { method: 'DELETE' })
    ElMessage.success('Subscriber removed')
    await fetchList()
  } catch (err: any) {
    if (err !== 'cancel' && err?.message) ElMessage.error(err.message)
  }
}

onMounted(fetchList)
</script>

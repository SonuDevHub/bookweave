<template>
  <PageShell>
    <div class="filter-bar-oneline">
      <AppInput v-model="listQuery.search" class="filter-search" placeholder="Search book, reader, or review..." clearable @input="handleSearch">
        <template #prefix><Search :size="15" /></template>
      </AppInput>
      <AppSelect v-model="listQuery.status" class="filter-select" placeholder="Moderation Status" :options="statusOptions" clearable @change="handleFilter" />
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
      <template #book="{ row }">
        <span class="bw-cell-ellipsis" :title="row.bookId?.title || 'NA'" style="font-weight: 600; color: var(--bw-ink)">{{ row.bookId?.title || 'NA' }}</span>
      </template>
      <template #photo="{ row }">
        <div style="display: flex; align-items: center; justify-content: center">
          <AppAvatar :name="row.userId?.name || 'R'" :src="row.userId?.profileImage?.url" :color="row.userId?.avatarColor" size="xs" />
        </div>
      </template>
      <template #reader="{ row }">
        <span class="bw-cell-ellipsis" :title="row.userId?.name || 'Reader'">{{ row.userId?.name || 'Reader' }}</span>
      </template>
      <template #rating="{ row }">
        <span style="color: #b47b21; font-weight: 700">★ {{ row.rating }}</span>
      </template>
      <template #verified="{ row }">
        <StatusTag :status="row.isVerifiedPurchase ? 'positive' : 'info'" :label="row.isVerifiedPurchase ? 'Verified' : 'Standard'" />
      </template>
      <template #status="{ row }">
        <StatusTag :status="mapStatus(row.status)" :label="row.status || 'pending'" />
      </template>
      <template #actions="{ row }">
        <div class="actions-group">
          <RouterLink :to="`/reviews/view/${row._id}`" title="View Review">
            <AppButton size="small" variant="outline" class="table-icon-btn"><Eye :size="14" /></AppButton>
          </RouterLink>
          <AppButton v-if="auth.can('reviews', 'approve') && row.status !== 'approved'" size="small" variant="primary" class="table-icon-btn" title="Approve" @click="setStatus(row, 'approved')">
            <Check :size="14" />
          </AppButton>
          <AppButton v-if="auth.can('reviews', 'approve') && row.status !== 'hidden'" size="small" variant="neutral" class="table-icon-btn" title="Hide" @click="setStatus(row, 'hidden')">
            <EyeOff :size="14" />
          </AppButton>
          <AppButton v-if="auth.can('reviews', 'delete')" size="small" variant="danger" class="table-icon-btn" title="Delete" @click="removeRow(row)">
            <Trash2 :size="14" />
          </AppButton>
        </div>
      </template>
    </DataTable>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Check, Eye, EyeOff, Search, Trash2 } from 'lucide-vue-next'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminApi } from '@/api/client'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import DataTable from '@/components/DataTable/index.vue'
import AppInput from '@/components/Input/index.vue'
import AppSelect from '@/components/Select/index.vue'
import AppButton from '@/components/Button/index.vue'
import AppAvatar from '@/components/Avatar/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'

defineOptions({ name: 'ReviewsView' })

const auth = useAdminAuthStore()
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
const listQuery = reactive({ page: 1, limit: 10, search: '', status: '' })
let timer: number | undefined

const statusOptions = [
  { label: 'Approved', value: 'approved' },
  { label: 'Pending', value: 'pending' },
  { label: 'Hidden', value: 'hidden' },
]

const columns = [
  { label: 'Book', slot: 'book', minWidth: 160, showOverflowTooltip: true },
  { label: 'Photo', slot: 'photo', width: 72, align: 'center' as const, showOverflowTooltip: false },
  { label: 'Reader', slot: 'reader', minWidth: 140 },
  { label: 'Rating', slot: 'rating', width: 85, align: 'center' as const },
  { label: 'Review', prop: 'body', minWidth: 230, showOverflowTooltip: true },
  { label: 'Purchase', slot: 'verified', width: 125, align: 'center' as const },
  { label: 'Status', slot: 'status', width: 130, align: 'center' as const },
  { label: 'Action', slot: 'actions', width: 162, align: 'center' as const },
]

function mapStatus(s: string) {
  if (s === 'approved') return 'positive'
  if (s === 'hidden') return 'negative'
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
    if (listQuery.search.trim()) qs.set('search', listQuery.search.trim())
    if (listQuery.status) qs.set('status', listQuery.status)
    const res = await adminApi<{ data: any[]; totalCount: number }>(`/reviews?${qs.toString()}`)
    list.value = res.data || []
    total.value = res.totalCount ?? list.value.length
  } catch (err: any) {
    ElMessage.error(err?.message || 'Failed to load reviews')
  } finally {
    loading.value = false
  }
}

async function setStatus(row: any, status: string) {
  try {
    await adminApi(`/reviews/${row._id}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
    ElMessage.success('Review updated')
    await fetchList()
  } catch (err: any) {
    ElMessage.error(err?.message || 'Moderation failed')
  }
}

async function removeRow(row: any) {
  try {
    await ElMessageBox.confirm('Delete this review permanently?', 'Confirm Delete', {
      type: 'warning',
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
    })
    await adminApi(`/reviews/${row._id}`, { method: 'DELETE' })
    ElMessage.success('Review deleted')
    await fetchList()
  } catch (err: any) {
    if (err !== 'cancel' && err?.message) ElMessage.error(err.message)
  }
}

onMounted(fetchList)
</script>

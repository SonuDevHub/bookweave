<template>
  <PageShell>
    <div class="filter-bar-oneline">
      <AppInput v-model="listQuery.search" class="filter-search" placeholder="Search admin email, action, or summary..." clearable @input="handleSearch">
        <template #prefix><Search :size="15" /></template>
      </AppInput>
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
      <template #time="{ row }">
        <span class="bw-tabular bw-muted" style="font-size: 12.5px">{{ formatDateTime(row.createdAt) }}</span>
      </template>
      <template #action="{ row }">
        <span class="code-badge">{{ row.action }}</span>
      </template>
    </DataTable>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Search } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { adminApi } from '@/api/client'
import { formatDateTime } from '@/utils/format'
import PageShell from '@/components/PageShell/index.vue'
import DataTable from '@/components/DataTable/index.vue'
import AppInput from '@/components/Input/index.vue'

defineOptions({ name: 'AuditLogsView' })

const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
let timer: number | undefined

const listQuery = reactive({ page: 1, limit: 20, search: '' })

const columns = [
  { label: 'Timestamp', slot: 'time', width: 195 },
  { label: 'Admin', prop: 'adminEmail', width: 200, showOverflowTooltip: true },
  { label: 'Action', slot: 'action', width: 185 },
  { label: 'Summary', prop: 'summary', minWidth: 260, showOverflowTooltip: true },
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
    const res = await adminApi<{ data: any[]; totalCount: number }>(`/audit-logs?${qs.toString()}`)
    list.value = res.data || []
    total.value = res.totalCount ?? list.value.length
  } catch (err: any) {
    ElMessage.error(err?.message || 'Failed to load audit logs')
  } finally {
    loading.value = false
  }
}

onMounted(fetchList)
</script>

<template>
  <PageShell>
    <div class="filter-bar-oneline">
      <AppInput v-model="listQuery.search" class="filter-search" placeholder="Search author name, bio..." clearable @input="handleSearch">
        <template #prefix><Search :size="15" /></template>
      </AppInput>
      <AppSelect v-model="listQuery.isFeatured" class="filter-select" placeholder="Featured" :options="[{ label: 'Featured', value: 'true' }, { label: 'Standard', value: 'false' }]" clearable @change="() => { listQuery.page = 1; fetchList() }" />
      <RouterLink v-if="auth.can('authors', 'create')" to="/authors/create" class="filter-btn-link">
        <AppButton variant="primary" class="filter-btn-add"><Plus :size="15" style="margin-right: 5px" /> Add Author</AppButton>
      </RouterLink>
    </div>

    <DataTable :data="list" :columns="columns" :loading="loading" :current-page="listQuery.page" :page-size="listQuery.limit" :total="total" @current-change="(p: number) => { listQuery.page = p; fetchList() }" @size-change="(s: number) => { listQuery.limit = s; listQuery.page = 1; fetchList() }">
      <template #photo="{ row }">
        <div style="display: flex; align-items: center; justify-content: center">
          <AppAvatar :name="row.name" :src="row.profileImage?.url || ''" size="sm" />
        </div>
      </template>
      <template #author="{ row }">
        <strong class="bw-cell-ellipsis" :title="row.name">{{ row.name }}</strong>
      </template>
      <template #featured="{ row }">
        <StatusTag :status="row.isFeatured ? 'positive' : 'info'" :label="row.isFeatured ? 'Featured' : 'Standard'" />
      </template>
      <template #actions="{ row }">
        <div class="actions-group">
          <RouterLink v-if="auth.can('authors', 'edit')" :to="`/authors/edit/${row._id}`"><AppButton size="small" variant="primary" class="table-icon-btn"><Pencil :size="14" /></AppButton></RouterLink>
          <RouterLink :to="`/authors/view/${row._id}`"><AppButton size="small" variant="outline" class="table-icon-btn"><Eye :size="14" /></AppButton></RouterLink>
          <AppButton v-if="auth.can('authors', 'delete')" size="small" variant="danger" class="table-icon-btn" @click="removeRow(row)"><Trash2 :size="14" /></AppButton>
        </div>
      </template>
    </DataTable>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-vue-next'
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

defineOptions({ name: 'AuthorsIndex' })
const auth = useAdminAuthStore()
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
let timer: number | undefined
const listQuery = reactive({ page: 1, limit: 10, search: '', isFeatured: '' })

const columns = [
  { label: 'Photo', slot: 'photo', width: 76, align: 'center' as const, showOverflowTooltip: false },
  { label: 'Author', slot: 'author', minWidth: 180 },
  { label: 'Designation', prop: 'designation', minWidth: 140 },
  { label: 'Books', prop: 'bookCount', width: 85, align: 'center' as const },
  { label: 'Visibility', slot: 'featured', width: 120, align: 'center' as const },
  { label: 'Action', slot: 'actions', width: 130, align: 'center' as const },
]

function handleSearch() {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => { listQuery.page = 1; fetchList() }, 300)
}

async function fetchList() {
  loading.value = true
  try {
    const p = new URLSearchParams({ page: String(listQuery.page), limit: String(listQuery.limit) })
    if (listQuery.search.trim()) p.set('search', listQuery.search.trim())
    if (listQuery.isFeatured) p.set('isFeatured', listQuery.isFeatured)
    const res = await adminApi<{ data: any[]; totalCount: number }>(`/authors?${p.toString()}`)
    list.value = res.data || []
    total.value = res.totalCount || 0
  } finally { loading.value = false }
}

async function removeRow(row: any) {
  try {
    await ElMessageBox.confirm(`Remove author "${row.name}"?`, 'Confirm', { type: 'warning' })
    await adminApi(`/authors/${row._id}`, { method: 'DELETE' })
    ElMessage.success('Author removed')
    fetchList()
  } catch { /* cancelled */ }
}

onMounted(fetchList)
</script>

<template>
  <PageShell>
    <div class="filter-bar-oneline">
      <AppInput v-model="listQuery.search" class="filter-search" placeholder="Search role name or description..." clearable @input="handleSearch">
        <template #prefix><Search :size="15" /></template>
      </AppInput>
      <AppSelect v-model="listQuery.isActive" class="filter-select" placeholder="Status" :options="[{ label: 'Active', value: 'true' }, { label: 'Inactive', value: 'false' }]" clearable @change="() => { listQuery.page = 1; fetchList() }" />
      <RouterLink v-if="auth.can('roles', 'create')" to="/roles/create" class="filter-btn-link">
        <AppButton variant="primary" class="filter-btn-add"><Plus :size="15" style="margin-right: 5px" /> Create Role</AppButton>
      </RouterLink>
    </div>

    <DataTable :data="list" :columns="columns" :loading="loading" :current-page="listQuery.page" :page-size="listQuery.limit" :total="total" @current-change="(p: number) => { listQuery.page = p; fetchList() }" @size-change="(s: number) => { listQuery.limit = s; listQuery.page = 1; fetchList() }">
      <template #name="{ row }">
        <div>
          <strong style="color: var(--bw-ink)">{{ row.name }}</strong>
          <span v-if="row.isSystem" class="code-badge" style="margin-left: 8px; font-size: 10px">SYSTEM</span>
        </div>
      </template>
      <template #status="{ row }">
        <StatusTag :status="row.isActive ? 'positive' : 'negative'" :label="row.isActive ? 'Active' : 'Inactive'" />
      </template>
      <template #actions="{ row }">
        <div class="actions-group">
          <RouterLink v-if="auth.can('roles', 'edit') && !row.isSystem" :to="`/roles/edit/${row._id}`"><AppButton size="small" variant="primary" class="table-icon-btn"><Pencil :size="14" /></AppButton></RouterLink>
          <RouterLink :to="`/roles/view/${row._id}`"><AppButton size="small" variant="outline" class="table-icon-btn"><Eye :size="14" /></AppButton></RouterLink>
          <AppButton v-if="auth.can('roles', 'delete') && !row.isSystem" size="small" variant="danger" class="table-icon-btn" :disabled="row.adminCount > 0" :title="row.adminCount > 0 ? 'Role is assigned to sub-admins' : 'Delete'" @click="removeRow(row)"><Trash2 :size="14" /></AppButton>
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
import StatusTag from '@/components/StatusTag/index.vue'

defineOptions({ name: 'RolesIndex' })
const auth = useAdminAuthStore()
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
let timer: number | undefined
const listQuery = reactive({ page: 1, limit: 10, search: '', isActive: '' })

const columns = [
  { label: 'Role Name', slot: 'name', minWidth: 200 },
  { label: 'Description', prop: 'description', minWidth: 220, showOverflowTooltip: true },
  { label: 'Permissions', prop: 'permissionCount', width: 115, align: 'center' as const },
  { label: 'Sub-Admins', prop: 'adminCount', width: 110, align: 'center' as const },
  { label: 'Status', slot: 'status', width: 110, align: 'center' as const },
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
    if (listQuery.isActive) p.set('isActive', listQuery.isActive)
    const res = await adminApi<{ data: any[]; totalCount: number }>(`/roles?${p.toString()}`)
    list.value = res.data || []
    total.value = res.totalCount || 0
  } finally { loading.value = false }
}

async function removeRow(row: any) {
  try {
    await ElMessageBox.confirm(`Delete role "${row.name}"?`, 'Confirm Delete', { type: 'warning' })
    await adminApi(`/roles/${row._id}`, { method: 'DELETE' })
    ElMessage.success('Role deleted')
    fetchList()
  } catch { /* cancelled */ }
}

onMounted(fetchList)
</script>

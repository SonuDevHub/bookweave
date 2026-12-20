<template>
  <PageShell>
    <div class="filter-bar-oneline">
      <AppInput v-model="listQuery.search" class="filter-search" placeholder="Search name, email, phone..." clearable @input="handleSearch">
        <template #prefix><Search :size="15" /></template>
      </AppInput>
      <AppSelect v-model="listQuery.roleId" class="filter-select" placeholder="Role" :options="roleOptions" clearable @change="() => { listQuery.page = 1; fetchList() }" />
      <AppSelect v-model="listQuery.isActive" class="filter-select" placeholder="Status" :options="[{ label: 'Active', value: 'true' }, { label: 'Inactive', value: 'false' }]" clearable @change="() => { listQuery.page = 1; fetchList() }" />
      <RouterLink v-if="auth.can('subadmins', 'create')" to="/subadmins/create" class="filter-btn-link">
        <AppButton variant="primary" class="filter-btn-add"><Plus :size="15" style="margin-right: 5px" /> Add Sub-Admin</AppButton>
      </RouterLink>
    </div>

    <DataTable :data="list" :columns="columns" :loading="loading" :current-page="listQuery.page" :page-size="listQuery.limit" :total="total" @current-change="(p: number) => { listQuery.page = p; fetchList() }" @size-change="(s: number) => { listQuery.limit = s; listQuery.page = 1; fetchList() }">
      <template #photo="{ row }">
        <div style="display: flex; align-items: center; justify-content: center">
          <AppAvatar :name="row.name" :src="row.profileImage?.url || ''" :color="row.avatarColor" size="sm" />
        </div>
      </template>
      <template #name="{ row }">
        <div style="min-width: 0; display: inline-flex; align-items: center; justify-content: center; gap: 6px" :title="row.name">
          <strong class="text-clamp-1">{{ row.name }}</strong>
          <span v-if="row.isSuperAdmin" class="code-badge" style="font-size: 10px; flex-shrink: 0">OWNER</span>
        </div>
      </template>
      <template #role="{ row }">
        <span class="bw-cell-ellipsis" :title="row.roleId?.name || row.role || 'Unassigned'">{{ row.roleId?.name || row.role || 'Unassigned' }}</span>
      </template>
      <template #status="{ row }"><StatusTag :status="row.isActive ? 'positive' : 'negative'" :label="row.isActive ? 'Active' : 'Inactive'" /></template>
      <template #actions="{ row }">
        <div class="actions-group">
          <RouterLink v-if="auth.can('subadmins', 'edit')" :to="`/subadmins/edit/${row._id}`"><AppButton size="small" variant="primary" class="table-icon-btn"><Pencil :size="14" /></AppButton></RouterLink>
          <RouterLink :to="`/subadmins/view/${row._id}`"><AppButton size="small" variant="outline" class="table-icon-btn"><Eye :size="14" /></AppButton></RouterLink>
          <AppButton v-if="auth.can('subadmins', 'delete') && !row.isSuperAdmin" size="small" variant="danger" class="table-icon-btn" @click="removeRow(row)"><Trash2 :size="14" /></AppButton>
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

defineOptions({ name: 'SubAdminsIndex' })
const auth = useAdminAuthStore()
const loading = ref(false)
const list = ref<any[]>([])
const roleOptions = ref<any[]>([])
const total = ref(0)
let timer: number | undefined
const listQuery = reactive({ page: 1, limit: 10, search: '', roleId: '', isActive: '' })

const columns = [
  { label: 'Photo', slot: 'photo', width: 76, align: 'center' as const, showOverflowTooltip: false },
  { label: 'Admin', slot: 'name', minWidth: 190 },
  { label: 'Email', prop: 'email', minWidth: 200 },
  { label: 'Role', slot: 'role', width: 160, align: 'center' as const },
  { label: 'Status', slot: 'status', width: 125, align: 'center' as const },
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
    if (listQuery.roleId) p.set('roleId', listQuery.roleId)
    if (listQuery.isActive) p.set('isActive', listQuery.isActive)
    const res = await adminApi<{ data: any[]; totalCount: number }>(`/subadmins?${p.toString()}`)
    list.value = res.data || []
    total.value = res.totalCount || 0
  } finally { loading.value = false }
}

async function removeRow(row: any) {
  try {
    await ElMessageBox.confirm(`Delete sub-admin "${row.email}"?`, 'Confirm Delete', { type: 'warning' })
    await adminApi(`/subadmins/${row._id}`, { method: 'DELETE' })
    ElMessage.success('Sub-admin deleted')
    fetchList()
  } catch { /* cancelled */ }
}

onMounted(async () => {
  if (auth.can('roles', 'view')) {
    const r = await adminApi<{ data: any[] }>('/roles?limit=100').catch(() => ({ data: [] }))
    roleOptions.value = (r.data || []).map((x) => ({ label: x.name, value: x._id }))
  }
  fetchList()
})
</script>

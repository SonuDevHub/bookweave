<template>
  <PageShell>
    <div class="filter-bar-oneline">
      <AppInput v-model="listQuery.search" class="filter-search" placeholder="Search name, email, or phone..." clearable @input="handleSearch">
        <template #prefix><Search :size="15" /></template>
      </AppInput>
      <AppSelect v-model="listQuery.isAuthor" class="filter-select" placeholder="Account Type" :options="roleOptions" clearable @change="handleFilter" />
      <AppSelect v-model="listQuery.isBlocked" class="filter-select" placeholder="Status" :options="statusOptions" clearable @change="handleFilter" />
      <RouterLink v-if="auth.can('users', 'create')" to="/users/create" class="filter-btn-link">
        <AppButton variant="primary" class="filter-btn-add">
          <Plus :size="15" style="margin-right: 5px" /> Add User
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
      <template #photo="{ row }">
        <div style="display: flex; align-items: center; justify-content: center">
          <AppAvatar :name="row.name" :src="row.profileImage?.url" :color="row.avatarColor" size="sm" />
        </div>
      </template>
      <template #user="{ row }">
        <span class="bw-cell-ellipsis" :title="row.name || 'NA'" style="font-weight: 600; color: var(--bw-ink)">{{ row.name || 'NA' }}</span>
      </template>
      <template #type="{ row }">
        <StatusTag :status="row.isAuthor ? 'info' : 'pending'" :label="row.isAuthor ? 'Author' : 'Reader'" />
      </template>
      <template #verified="{ row }">
        <StatusTag :status="row.emailVerified ? 'positive' : 'pending'" :label="row.emailVerified ? 'Verified' : 'Unverified'" />
      </template>
      <template #status="{ row }">
        <StatusTag :status="row.isBlocked ? 'negative' : 'positive'" :label="row.isBlocked ? 'Blocked' : 'Active'" />
      </template>
      <template #joined="{ row }">
        <span class="bw-tabular bw-muted" style="font-size: 12.5px">{{ formatDate(row.createdAt) }}</span>
      </template>
      <template #actions="{ row }">
        <div class="actions-group">
          <RouterLink v-if="auth.can('users', 'edit')" :to="`/users/edit/${row._id}`" title="Edit User">
            <AppButton size="small" variant="primary" class="table-icon-btn"><Pencil :size="14" /></AppButton>
          </RouterLink>
          <RouterLink :to="`/users/view/${row._id}`" title="View User">
            <AppButton size="small" variant="outline" class="table-icon-btn"><Eye :size="14" /></AppButton>
          </RouterLink>
          <AppButton
            v-if="auth.can('users', 'edit')"
            size="small"
            :variant="row.isBlocked ? 'primary' : 'danger'"
            class="table-icon-btn"
            :title="row.isBlocked ? 'Unblock User' : 'Block User'"
            @click="toggleBlock(row)"
          >
            <component :is="row.isBlocked ? ShieldCheck : ShieldBan" :size="14" />
          </AppButton>
        </div>
      </template>
    </DataTable>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Eye, Pencil, Plus, Search, ShieldBan, ShieldCheck } from 'lucide-vue-next'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminApi, formatDate } from '@/api/client'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import DataTable from '@/components/DataTable/index.vue'
import AppInput from '@/components/Input/index.vue'
import AppSelect from '@/components/Select/index.vue'
import AppButton from '@/components/Button/index.vue'
import AppAvatar from '@/components/Avatar/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'

defineOptions({ name: 'UsersIndex' })

const auth = useAdminAuthStore()
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
let timer: number | undefined

const listQuery = reactive({ page: 1, limit: 10, search: '', isAuthor: '', isBlocked: '' })

const roleOptions = [
  { label: 'Authors', value: 'true' },
  { label: 'Readers', value: 'false' },
]

const statusOptions = [
  { label: 'Active', value: 'false' },
  { label: 'Blocked', value: 'true' },
]

const columns = [
  { label: 'Photo', slot: 'photo', width: 76, align: 'center' as const, showOverflowTooltip: false },
  { label: 'Name', slot: 'user', minWidth: 150 },
  { label: 'Email', prop: 'email', minWidth: 190 },
  { label: 'Type', slot: 'type', width: 115, align: 'center' as const },
  { label: 'Verified', slot: 'verified', width: 120, align: 'center' as const },
  { label: 'Status', slot: 'status', width: 120, align: 'center' as const },
  { label: 'Joined', slot: 'joined', width: 115, align: 'center' as const },
  { label: 'Action', slot: 'actions', width: 130, align: 'center' as const },
]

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
    if (listQuery.isAuthor !== '') qs.set('isAuthor', listQuery.isAuthor)
    if (listQuery.isBlocked !== '') qs.set('isBlocked', listQuery.isBlocked)
    const res = await adminApi<{ data: any[]; totalCount: number }>(`/users?${qs.toString()}`)
    list.value = res.data || []
    total.value = res.totalCount ?? list.value.length
  } catch (err: any) {
    ElMessage.error(err?.message || 'Failed to load users')
  } finally {
    loading.value = false
  }
}

async function toggleBlock(row: any) {
  const next = !row.isBlocked
  try {
    await ElMessageBox.confirm(
      `${next ? 'Block' : 'Unblock'} "${row.name}"? ${next ? 'Their active sessions will be revoked.' : ''}`,
      'Confirm Status Change',
      { type: 'warning', confirmButtonText: next ? 'Block' : 'Unblock', cancelButtonText: 'Cancel' }
    )
    await adminApi(`/users/${row._id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isBlocked: next }),
    })
    ElMessage.success(next ? 'User blocked' : 'User unblocked')
    await fetchList()
  } catch (err: any) {
    if (err !== 'cancel' && err?.message) ElMessage.error(err.message)
  }
}

onMounted(fetchList)
</script>

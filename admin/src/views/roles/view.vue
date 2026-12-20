<template>
  <PageShell :show-back="true">
    <TabsPanel v-model="activeTab">
      <el-tab-pane label="Role & Permissions" name="details">
        <section v-loading="loading">
          <div class="pagebordersection">
            <div class="pagebordersectionheading">
              <span>Role Information</span>
              <StatusTag :status="role.isActive ? 'positive' : 'negative'" :label="role.isActive ? 'Active' : 'Inactive'" />
            </div>
            <el-form label-position="top">
              <el-row :gutter="20">
                <el-col :md="8" :xs="24"><el-form-item label="Role Name"><span class="view-large-content">{{ role.name || 'NA' }}</span></el-form-item></el-col>
                <el-col :md="8" :xs="24"><el-form-item label="Slug"><span class="code-badge">{{ role.slug || 'NA' }}</span></el-form-item></el-col>
                <el-col :md="8" :xs="24">
                  <div class="frightupdatebtn">
                    <RouterLink v-if="auth.can('roles', 'edit') && !role.isSystem" :to="`/roles/edit/${role._id}`">
                      <AppButton variant="primary"><Pencil :size="15" style="margin-right: 5px" /> Edit Role</AppButton>
                    </RouterLink>
                  </div>
                </el-col>
                <el-col :span="24"><el-form-item label="Description"><span class="view-value" style="font-weight: 400">{{ role.description || 'NA' }}</span></el-form-item></el-col>
              </el-row>
            </el-form>
          </div>

          <div class="pagebordersection">
            <div class="pagebordersectionheading"><span>Assigned Permissions</span></div>
            <PermissionMatrix :model-value="role.permissions || {}" :modules="modulesMeta" :readonly="true" />
          </div>

          <div class="pagebordersection">
            <div class="pagebordersectionheading"><span>Record Information</span></div>
            <el-form label-position="top">
              <el-row :gutter="20">
                <el-col :md="12" :xs="24"><el-form-item label="Created At"><span class="view-value">{{ formatDateTime(role.createdAt) }}</span></el-form-item></el-col>
                <el-col :md="12" :xs="24"><el-form-item label="Updated At"><span class="view-value">{{ formatDateTime(role.updatedAt) }}</span></el-form-item></el-col>
              </el-row>
            </el-form>
          </div>

          <div class="actions-centered">
            <RouterLink to="/roles"><AppButton variant="neutral"><ArrowLeft :size="15" style="margin-right: 6px" /> Back</AppButton></RouterLink>
          </div>
        </section>
      </el-tab-pane>

      <el-tab-pane :label="`Assigned Sub-Admins (${(role.assignedAdmins || []).length})`" name="admins" lazy>
        <DataTable :data="role.assignedAdmins || []" :columns="adminCols" :show-pagination="false">
          <template #photo="{ row }">
            <div style="display: flex; align-items: center; justify-content: center">
              <AppAvatar :name="row.name" :src="row.profileImage?.url || ''" :color="row.avatarColor" size="sm" />
            </div>
          </template>
          <template #name="{ row }">
            <RouterLink :to="`/subadmins/view/${row._id}`" class="bw-cell-ellipsis" :title="row.name" style="color: var(--bw-primary); font-weight: 600">{{ row.name }}</RouterLink>
          </template>
          <template #status="{ row }"><StatusTag :status="row.isActive ? 'positive' : 'negative'" :label="row.isActive ? 'Active' : 'Inactive'" /></template>
        </DataTable>
      </el-tab-pane>
    </TabsPanel>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, Pencil } from 'lucide-vue-next'
import { adminApi } from '@/api/client'
import { formatDateTime } from '@/utils/format'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import TabsPanel from '@/components/TabsPanel/index.vue'
import DataTable from '@/components/DataTable/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'
import AppButton from '@/components/Button/index.vue'
import AppAvatar from '@/components/Avatar/index.vue'
import PermissionMatrix, { type PermModuleMeta } from '@/components/PermissionMatrix/index.vue'

defineOptions({ name: 'RoleView' })
const route = useRoute()
const auth = useAdminAuthStore()
const activeTab = ref('details')
const loading = ref(true)
const role = ref<any>({})
const modulesMeta = ref<PermModuleMeta[]>([])

const adminCols = [
  { label: 'Photo', slot: 'photo', width: 76, align: 'center' as const, showOverflowTooltip: false },
  { label: 'Name', slot: 'name', minWidth: 180 },
  { label: 'Email', prop: 'email', minWidth: 220 },
  { label: 'Status', slot: 'status', width: 125, align: 'center' as const },
]

onMounted(async () => {
  try {
    const [mRes, rRes] = await Promise.all([
      adminApi<{ data: PermModuleMeta[] }>('/roles/modules'),
      adminApi<{ data: any }>(`/roles/${route.params.id}`),
    ])
    modulesMeta.value = mRes.data || []
    role.value = rRes.data || {}
  } finally { loading.value = false }
})
</script>

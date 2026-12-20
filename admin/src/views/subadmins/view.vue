<template>
  <PageShell :show-back="true">
    <TabsPanel v-model="activeTab">
      <el-tab-pane label="Account Details" name="details">
        <section v-loading="loading">
          <div class="pagebordersection">
            <div class="pagebordersectionheading">
              <span>Sub-Admin Information</span>
              <StatusTag :status="adminDoc.isActive ? 'positive' : 'negative'" :label="adminDoc.isActive ? 'Active' : 'Inactive'" />
            </div>
            <el-form label-position="top">
              <el-row :gutter="20">
                <el-col :md="12" :xs="24"><el-form-item label="Photo"><AppAvatar :name="adminDoc.name || 'A'" :src="adminDoc.profileImage?.url || ''" :color="adminDoc.avatarColor" size="xl" shape="rounded" /></el-form-item></el-col>
                <el-col :md="12" :xs="24">
                  <div class="frightupdatebtn">
                    <AppButton v-if="auth.can('subadmins', 'edit')" variant="outline" @click="pwdModal = true"><Lock :size="14" style="margin-right: 5px" /> Reset Password</AppButton>
                    <RouterLink v-if="auth.can('subadmins', 'edit')" :to="`/subadmins/edit/${adminDoc._id}`"><AppButton variant="primary"><Pencil :size="14" style="margin-right: 5px" /> Update</AppButton></RouterLink>
                  </div>
                </el-col>
                <el-col :md="8" :xs="24"><el-form-item label="Full Name"><span class="view-large-content">{{ adminDoc.name || 'NA' }}</span></el-form-item></el-col>
                <el-col :md="8" :xs="24"><el-form-item label="Email"><span class="view-value">{{ adminDoc.email || 'NA' }}</span></el-form-item></el-col>
                <el-col :md="8" :xs="24"><el-form-item label="Assigned Role"><span class="code-badge">{{ adminDoc.roleId?.name || adminDoc.role || 'NA' }}</span></el-form-item></el-col>
                <el-col :md="8" :xs="24"><el-form-item label="Mobile"><span class="view-value">{{ adminDoc.mobile ? `${adminDoc.mobilePrefix || ''} ${adminDoc.mobile}` : 'NA' }}</span></el-form-item></el-col>
                <el-col :md="8" :xs="24"><el-form-item label="Last Login"><span class="view-value">{{ formatDateTime(adminDoc.lastLoginAt) }}</span></el-form-item></el-col>
              </el-row>
            </el-form>
          </div>
          <div class="actions-centered">
            <RouterLink to="/subadmins"><AppButton variant="neutral"><ArrowLeft :size="15" style="margin-right: 6px" /> Back</AppButton></RouterLink>
          </div>
        </section>
      </el-tab-pane>
      <el-tab-pane label="Effective Permissions" name="perms" lazy>
        <div class="pagebordersection">
          <PermissionMatrix :model-value="adminDoc.roleId?.permissions || {}" :modules="modulesMeta" :readonly="true" />
        </div>
      </el-tab-pane>
    </TabsPanel>

    <FormModal v-model="pwdModal" title="Reset Sub-Admin Password" width="440px">
      <el-form label-position="top">
        <el-form-item label="New Password">
          <div style="display: flex; gap: 8px; width: 100%">
            <AppInput v-model="newPwd" type="password" show-password />
            <AppButton variant="outline" @click="newPwd = generateRandomPassword(12)">Generate</AppButton>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <AppButton variant="neutral" size="small" @click="pwdModal = false">Cancel</AppButton>
        <AppButton variant="primary" size="small" @click="resetPwd">Update Password</AppButton>
      </template>
    </FormModal>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, Lock, Pencil } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { adminApi } from '@/api/client'
import { formatDateTime, generateRandomPassword } from '@/utils/format'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import TabsPanel from '@/components/TabsPanel/index.vue'
import AppButton from '@/components/Button/index.vue'
import AppInput from '@/components/Input/index.vue'
import AppAvatar from '@/components/Avatar/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'
import FormModal from '@/components/FormModal/index.vue'
import PermissionMatrix, { type PermModuleMeta } from '@/components/PermissionMatrix/index.vue'

defineOptions({ name: 'SubAdminView' })
const route = useRoute()
const auth = useAdminAuthStore()
const activeTab = ref('details')
const loading = ref(true)
const adminDoc = ref<any>({})
const modulesMeta = ref<PermModuleMeta[]>([])
const pwdModal = ref(false)
const newPwd = ref('')

async function resetPwd() {
  if (newPwd.value.length < 8) return ElMessage.warning('Password must be at least 8 characters')
  await adminApi(`/subadmins/${adminDoc.value._id}/password`, { method: 'PATCH', body: JSON.stringify({ password: newPwd.value }) })
  ElMessage.success('Password reset successfully')
  pwdModal.value = false
  newPwd.value = ''
}

onMounted(async () => {
  try {
    const [rRes, mRes] = await Promise.all([
      adminApi<{ data: any }>(`/subadmins/${route.params.id}`),
      adminApi<{ data: PermModuleMeta[] }>('/roles/modules').catch(() => ({ data: [] })),
    ])
    adminDoc.value = rRes.data || {}
    modulesMeta.value = mRes.data || []
  } finally { loading.value = false }
})
</script>

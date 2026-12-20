<template>
  <PageShell v-loading="detailLoading" :show-back="true">
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
      <div class="pagebordersection">
        <div class="pagebordersectionheading">
          <span>{{ isEdit ? 'Update Role' : 'Role Details' }}</span>
          <StatusTag :status="form.isActive ? 'positive' : 'negative'" :label="form.isActive ? 'Active' : 'Inactive'" />
        </div>
        <el-row :gutter="20">
          <el-col :md="10" :xs="24">
            <el-form-item label="Role Name" prop="name">
              <AppInput v-model="form.name" placeholder="e.g. Editorial Manager, Finance Officer" />
            </el-form-item>
          </el-col>
          <el-col :md="10" :xs="24">
            <el-form-item label="Description">
              <AppInput v-model="form.description" placeholder="Short summary of what this role handles" />
            </el-form-item>
          </el-col>
          <el-col :md="4" :xs="24">
            <el-form-item label="Status">
              <el-switch v-model="form.isActive" active-text="Active" inactive-text="Off" />
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <div class="pagebordersection">
        <div class="pagebordersectionheading">
          <span>Module Permissions Matrix</span>
          <span class="bw-muted" style="font-size: 12px; font-weight: 400">Click column headers or "All" to bulk toggle</span>
        </div>
        <PermissionMatrix v-model="form.permissions" :modules="modulesMeta" />
      </div>

      <div class="actions-centered">
        <RouterLink to="/roles"><AppButton variant="neutral"><ArrowLeft :size="15" style="margin-right: 6px" /> Cancel</AppButton></RouterLink>
        <AppButton variant="primary" :loading="saving" @click="submit"><CheckCircle2 :size="15" style="margin-right: 6px" /> {{ isEdit ? 'Update Role' : 'Create Role' }}</AppButton>
      </div>
    </el-form>
  </PageShell>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, CheckCircle2 } from 'lucide-vue-next'
import { ElMessage, type FormInstance } from 'element-plus'
import { adminApi } from '@/api/client'
import PageShell from '@/components/PageShell/index.vue'
import AppButton from '@/components/Button/index.vue'
import AppInput from '@/components/Input/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'
import PermissionMatrix, { type PermModuleMeta } from '@/components/PermissionMatrix/index.vue'

defineOptions({ name: 'RoleCreate' })
const route = useRoute()
const router = useRouter()
const formRef = ref<FormInstance>()
const roleId = computed(() => String(route.params.id || ''))
const isEdit = computed(() => Boolean(roleId.value))
const detailLoading = ref(false)
const saving = ref(false)
const modulesMeta = ref<PermModuleMeta[]>([])

const form = reactive({
  name: '',
  description: '',
  isActive: true,
  permissions: {} as Record<string, string[]>,
})

const rules = { name: [{ required: true, message: 'Role name is required', trigger: 'blur' }] }

async function submit() {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) return
  saving.value = true
  try {
    if (isEdit.value) await adminApi(`/roles/${roleId.value}`, { method: 'PATCH', body: JSON.stringify(form) })
    else await adminApi('/roles', { method: 'POST', body: JSON.stringify(form) })
    ElMessage.success(isEdit.value ? 'Role updated' : 'Role created')
    router.push('/roles')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Save failed')
  } finally { saving.value = false }
}

onMounted(async () => {
  detailLoading.value = true
  try {
    const modRes = await adminApi<{ data: PermModuleMeta[] }>('/roles/modules')
    modulesMeta.value = modRes.data || []
    if (isEdit.value) {
      const res = await adminApi<{ data: any }>(`/roles/${roleId.value}`)
      form.name = res.data.name || ''
      form.description = res.data.description || ''
      form.isActive = Boolean(res.data.isActive)
      form.permissions = res.data.permissions || {}
    }
  } finally { detailLoading.value = false }
})
</script>

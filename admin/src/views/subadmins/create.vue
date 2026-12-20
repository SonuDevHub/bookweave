<template>
  <PageShell v-loading="detailLoading" :show-back="true">
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" autocomplete="off">
      <div class="pagebordersection">
        <div class="pagebordersectionheading">
          <span>{{ isEdit ? 'Update Sub-Admin' : 'Sub-Admin Information' }}</span>
          <StatusTag :status="form.isActive ? 'positive' : 'negative'" :label="form.isActive ? 'Active' : 'Inactive'" />
        </div>
        <el-row :gutter="20">
          <el-col :span="24">
            <el-form-item label="Profile Photo">
              <div style="display: flex; align-items: center; gap: 16px">
                <AppAvatar :name="form.name || 'A'" :src="preview" size="xl" shape="rounded" />
                <label class="bw-pick-btn">Choose Photo <input type="file" accept="image/jpeg,image/png,image/webp" hidden @change="onFile" /></label>
              </div>
            </el-form-item>
          </el-col>
          <el-col :md="12" :xs="24"><el-form-item label="Full Name" prop="name"><AppInput v-model="form.name" /></el-form-item></el-col>
          <el-col :md="8" :xs="24"><el-form-item label="Assigned Role" prop="roleId"><AppSelect v-model="form.roleId" :options="roleOptions" placeholder="Select role" :disabled="isSuperAdminTarget" /></el-form-item></el-col>
          <el-col :md="4" :xs="24"><el-form-item label="Status"><el-switch v-model="form.isActive" :disabled="isSuperAdminTarget" active-text="Active" inactive-text="Off" /></el-form-item></el-col>
          <el-col :md="3" :xs="8"><el-form-item label="Prefix"><AppInput v-model="form.mobilePrefix" placeholder="+91" /></el-form-item></el-col>
          <el-col :md="9" :xs="16"><el-form-item label="Mobile Number"><AppInput v-model="form.mobile" /></el-form-item></el-col>
          <el-col :md="12" :xs="24"><el-form-item label="Login Email" prop="email"><AppInput v-model="form.email" type="email" /></el-form-item></el-col>
        </el-row>
      </div>

      <div class="pagebordersection">
        <div class="pagebordersectionheading"><span>Login Password</span></div>
        <el-row :gutter="20">
          <el-col :md="12" :xs="24">
            <el-form-item :label="isEdit ? 'New Password (leave blank to keep unchanged)' : 'Password'" prop="password">
              <AppInput v-model="form.password" type="password" show-password placeholder="Min. 8 characters" />
            </el-form-item>
          </el-col>
          <el-col :md="12" :xs="24">
            <el-form-item label="Confirm Password" prop="confirmPassword">
              <div style="display: flex; gap: 8px; width: 100%">
                <AppInput v-model="form.confirmPassword" type="password" show-password />
                <AppButton variant="outline" style="white-space: nowrap" @click="genPwd"><KeyRound :size="14" style="margin-right: 4px" /> Generate</AppButton>
              </div>
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <div class="actions-centered">
        <RouterLink to="/subadmins"><AppButton variant="neutral"><ArrowLeft :size="15" style="margin-right: 6px" /> Cancel</AppButton></RouterLink>
        <AppButton variant="primary" :loading="saving" @click="submit"><CheckCircle2 :size="15" style="margin-right: 6px" /> {{ isEdit ? 'Update Sub-Admin' : 'Create Sub-Admin' }}</AppButton>
      </div>
    </el-form>
  </PageShell>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, CheckCircle2, KeyRound } from 'lucide-vue-next'
import { ElMessage, type FormInstance } from 'element-plus'
import { adminApi } from '@/api/client'
import { generateRandomPassword } from '@/utils/format'
import PageShell from '@/components/PageShell/index.vue'
import AppButton from '@/components/Button/index.vue'
import AppInput from '@/components/Input/index.vue'
import AppSelect from '@/components/Select/index.vue'
import AppAvatar from '@/components/Avatar/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'

defineOptions({ name: 'SubAdminCreate' })
const route = useRoute()
const router = useRouter()
const formRef = ref<FormInstance>()
const id = computed(() => String(route.params.id || ''))
const isEdit = computed(() => Boolean(id.value))
const detailLoading = ref(false)
const saving = ref(false)
const isSuperAdminTarget = ref(false)
const roleOptions = ref<any[]>([])
const file = ref<File | null>(null)
const preview = ref('')

const form = reactive({
  name: '',
  email: '',
  mobilePrefix: '+91',
  mobile: '',
  roleId: '',
  isActive: true,
  password: '',
  confirmPassword: '',
})

const rules = {
  name: [{ required: true, message: 'Name is required', trigger: 'blur' }],
  email: [{ required: true, type: 'email', message: 'Valid email is required', trigger: 'blur' }],
  roleId: [{ required: true, message: 'Select a role', trigger: 'change' }],
}

function onFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  file.value = f
  preview.value = URL.createObjectURL(f)
}

function genPwd() {
  const pw = generateRandomPassword(12)
  form.password = pw
  form.confirmPassword = pw
  ElMessage.success('Strong password generated')
}

async function submit() {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) return
  if (!isEdit.value && form.password.length < 8) return ElMessage.warning('Password must be at least 8 characters')
  if (form.password && form.password !== form.confirmPassword) return ElMessage.warning('Passwords do not match')

  saving.value = true
  try {
    const fd = new FormData()
    fd.append('name', form.name)
    fd.append('email', form.email)
    fd.append('mobilePrefix', form.mobilePrefix)
    fd.append('mobile', form.mobile)
    fd.append('roleId', form.roleId)
    fd.append('isActive', String(form.isActive))
    if (form.password) fd.append('password', form.password)
    if (file.value) fd.append('profileImage', file.value)

    if (isEdit.value) await adminApi(`/subadmins/${id.value}`, { method: 'PATCH', body: fd })
    else await adminApi('/subadmins', { method: 'POST', body: fd })
    ElMessage.success(isEdit.value ? 'Sub-admin updated' : 'Sub-admin created')
    router.push('/subadmins')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Save failed')
  } finally { saving.value = false }
}

onMounted(async () => {
  detailLoading.value = true
  try {
    const r = await adminApi<{ data: any[] }>('/roles?limit=100')
    roleOptions.value = (r.data || []).map((x) => ({ label: x.name, value: x._id }))
    if (isEdit.value) {
      const res = await adminApi<{ data: any }>(`/subadmins/${id.value}`)
      const d = res.data
      isSuperAdminTarget.value = Boolean(d.isSuperAdmin)
      form.name = d.name || ''
      form.email = d.email || ''
      form.mobilePrefix = d.mobilePrefix || '+91'
      form.mobile = d.mobile || ''
      form.roleId = d.roleId?._id || d.roleId || ''
      form.isActive = Boolean(d.isActive)
      preview.value = d.profileImage?.url || ''
    }
  } finally { detailLoading.value = false }
})
</script>

<style scoped>
.bw-pick-btn { padding: 8px 14px; border: 1px solid var(--bw-border); border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: 500; background: #fff; }
.bw-pick-btn:hover { border-color: var(--bw-primary); color: var(--bw-primary); }
</style>

<template>
  <PageShell v-loading="detailLoading" :show-back="true">
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" autocomplete="off">
      <div class="pagebordersection">
        <div class="pagebordersectionheading">
          <span>{{ isEdit ? 'Update User Account' : 'User Information' }}</span>
          <StatusTag :status="form.isBlocked ? 'negative' : 'positive'" :label="form.isBlocked ? 'Blocked' : 'Active'" />
        </div>

        <el-row :gutter="20">
          <el-col :span="24">
            <el-form-item label="Profile Photo">
              <div style="display: flex; align-items: center; gap: 16px; flex-wrap: wrap">
                <AppAvatar :name="form.name || 'U'" :src="preview" size="xl" />
                <label class="bw-pick-btn">
                  <UploadCloud :size="15" /> {{ file ? file.name : 'Choose Photo' }}
                  <input type="file" accept="image/jpeg,image/png,image/webp" hidden @change="onFile" />
                </label>
              </div>
            </el-form-item>
          </el-col>
          <el-col :md="8" :sm="12" :xs="24">
            <el-form-item label="Full Name" prop="name">
              <AppInput v-model="form.name" placeholder="Full name" clearable />
            </el-form-item>
          </el-col>
          <el-col :md="8" :sm="12" :xs="24">
            <el-form-item label="Email Address" prop="email">
              <AppInput v-model="form.email" type="email" placeholder="user@example.com" :disabled="isEdit" clearable />
            </el-form-item>
          </el-col>
          <el-col :md="8" :sm="12" :xs="24">
            <el-form-item label="Phone Number">
              <AppInput v-model="form.phone" placeholder="+91 ..." clearable />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :md="8" :sm="12" :xs="24">
            <el-form-item :label="isEdit ? 'New Password (leave blank to keep current)' : 'Password (min 8 characters)'" prop="password">
              <AppInput v-model="form.password" type="password" show-password placeholder="Min 8 characters" />
            </el-form-item>
          </el-col>
          <el-col :md="8" :sm="12" :xs="24">
            <el-form-item label="Preferred Language">
              <AppSelect v-model="form.preferredLocale" :options="localeOptions" />
            </el-form-item>
          </el-col>
          <el-col :md="8" :sm="12" :xs="24">
            <el-form-item label="Preferred Currency">
              <AppSelect v-model="form.preferredCurrency" :options="currencyOptions" />
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <div class="pagebordersection">
        <div class="pagebordersectionheading"><span>Role &amp; Account Status</span></div>
        <el-row :gutter="20">
          <el-col :md="8" :sm="12" :xs="24">
            <el-form-item label="Author Account">
              <el-switch v-model="form.isAuthor" active-text="Author" inactive-text="Reader" />
            </el-form-item>
          </el-col>
          <el-col :md="8" :sm="12" :xs="24">
            <el-form-item label="Email Verified">
              <el-switch v-model="form.emailVerified" active-text="Verified" inactive-text="Unverified" />
            </el-form-item>
          </el-col>
          <el-col :md="8" :sm="12" :xs="24">
            <el-form-item label="Account Access">
              <el-switch v-model="form.isBlocked" active-text="Blocked" inactive-text="Active" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row v-if="form.isAuthor" :gutter="20">
          <el-col :md="8" :sm="12" :xs="24">
            <el-form-item label="Show on Website as Author">
              <el-switch v-model="form.showOnWebsite" active-text="Shown" inactive-text="Hidden" />
            </el-form-item>
          </el-col>
          <el-col :md="16" :sm="12" :xs="24">
            <el-form-item label="Author Designation">
              <AppInput v-model="form.designation" placeholder="Author, Poet, Educator..." clearable />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="Author Biography">
              <AppInput v-model="form.bio" type="textarea" :rows="3" placeholder="Short biography shown on public author & book pages..." />
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <div class="actions-centered">
        <RouterLink to="/users">
          <AppButton variant="neutral"><ArrowLeft :size="15" style="margin-right: 6px" /> Cancel</AppButton>
        </RouterLink>
        <AppButton variant="primary" :loading="saving" @click="submit">
          <CheckCircle2 :size="15" style="margin-right: 6px" /> {{ isEdit ? 'Update User' : 'Create User' }}
        </AppButton>
      </div>
    </el-form>
  </PageShell>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, CheckCircle2, UploadCloud } from 'lucide-vue-next'
import { ElMessage, type FormInstance } from 'element-plus'
import { adminApi } from '@/api/client'
import PageShell from '@/components/PageShell/index.vue'
import AppButton from '@/components/Button/index.vue'
import AppInput from '@/components/Input/index.vue'
import AppSelect from '@/components/Select/index.vue'
import AppAvatar from '@/components/Avatar/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'

defineOptions({ name: 'UserCreate' })

const route = useRoute()
const router = useRouter()
const formRef = ref<FormInstance>()
const userId = computed(() => String(route.params.id || ''))
const enquiryId = computed(() => String(route.query.enquiryId || ''))
const isEdit = computed(() => Boolean(userId.value))
const detailLoading = ref(false)
const saving = ref(false)
const file = ref<File | null>(null)
const preview = ref('')

const form = reactive({
  name: '',
  email: '',
  phone: '',
  password: '',
  isAuthor: false,
  showOnWebsite: true,
  emailVerified: true,
  isBlocked: false,
  preferredLocale: 'en',
  preferredCurrency: 'INR',
  designation: 'Author',
  bio: '',
})

const localeOptions = [
  { label: 'English', value: 'en' },
  { label: 'Hindi', value: 'hi' },
]

const currencyOptions = [
  { label: 'INR (₹)', value: 'INR' },
  { label: 'USD ($)', value: 'USD' },
  { label: 'EUR (€)', value: 'EUR' },
  { label: 'GBP (£)', value: 'GBP' },
]

const rules = computed(() => ({
  name: [{ required: true, message: 'Name is required', trigger: 'blur' }],
  email: [
    { required: true, message: 'Email is required', trigger: 'blur' },
    { type: 'email' as const, message: 'Enter a valid email address', trigger: 'blur' },
  ],
  password: isEdit.value
    ? [{ min: 8, message: 'Password must be at least 8 characters', trigger: 'blur' }]
    : [
        { required: true, message: 'Password is required', trigger: 'blur' },
        { min: 8, message: 'Password must be at least 8 characters', trigger: 'blur' },
      ],
}))

function onFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  if (preview.value && preview.value.startsWith('blob:')) URL.revokeObjectURL(preview.value)
  file.value = f
  preview.value = URL.createObjectURL(f)
}

async function loadDetail() {
  detailLoading.value = true
  try {
    const res = await adminApi<{ data: any }>(`/users/${userId.value}`)
    const u = res.data || {}
    Object.assign(form, {
      name: u.name || '',
      email: u.email || '',
      phone: u.phone || '',
      password: '',
      isAuthor: Boolean(u.isAuthor),
      showOnWebsite: u.authorProfile ? u.authorProfile.showOnWebsite !== false : true,
      emailVerified: Boolean(u.emailVerified),
      isBlocked: Boolean(u.isBlocked),
      preferredLocale: u.preferredLocale || 'en',
      preferredCurrency: u.preferredCurrency || 'INR',
      designation: u.authorProfile?.designation || 'Author',
      bio: u.authorProfile?.bio || '',
    })
    preview.value = u.profileImage?.url || ''
  } catch (err: any) {
    ElMessage.error(err?.message || 'Unable to load user')
    router.push('/users')
  } finally {
    detailLoading.value = false
  }
}

async function loadFromEnquiry() {
  if (!enquiryId.value || isEdit.value) return
  detailLoading.value = true
  try {
    const res = await adminApi<{ data: any }>(`/enquiries/${enquiryId.value}`)
    const e = res.data || {}
    Object.assign(form, {
      name: e.authorName || '',
      email: e.email || '',
      phone: e.phone || '',
      isAuthor: true,
      showOnWebsite: true,
      emailVerified: true,
      isBlocked: false,
      preferredLocale: e.language === 'hi' || e.locale === 'hi' ? 'hi' : 'en',
      designation: 'Author',
      bio: e.authorBio || '',
    })
  } catch (err: any) {
    ElMessage.error(err?.message || 'Unable to load enquiry details')
  } finally {
    detailLoading.value = false
  }
}

async function submit() {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) return

  saving.value = true
  try {
    const fd = new FormData()
    fd.append('name', form.name.trim())
    if (!isEdit.value) fd.append('email', form.email.trim().toLowerCase())
    fd.append('phone', form.phone.trim())
    if (form.password) fd.append('password', form.password)
    fd.append('isAuthor', String(form.isAuthor))
    fd.append('emailVerified', String(form.emailVerified))
    fd.append('isBlocked', String(form.isBlocked))
    fd.append('preferredLocale', form.preferredLocale)
    fd.append('preferredCurrency', form.preferredCurrency)
    if (form.isAuthor) {
      fd.append('showOnWebsite', String(form.showOnWebsite))
      fd.append('designation', form.designation.trim())
      fd.append('bio', form.bio.trim())
    }
    if (file.value) fd.append('profileImage', file.value)
    if (!isEdit.value && enquiryId.value) fd.append('enquiryId', enquiryId.value)

    if (isEdit.value) {
      await adminApi(`/users/${userId.value}`, { method: 'PATCH', body: fd })
      ElMessage.success('User updated successfully')
      router.push('/users')
    } else {
      await adminApi('/users', { method: 'POST', body: fd })
      ElMessage.success('User created successfully')
      router.push(enquiryId.value ? `/enquiries/view/${enquiryId.value}` : '/users')
    }
  } catch (err: any) {
    ElMessage.error(err?.message || 'Save failed')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  if (isEdit.value) loadDetail()
  else if (enquiryId.value) loadFromEnquiry()
})
</script>

<style scoped lang="scss">
.bw-pick-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 14px;
  border: 1px dashed var(--bw-border);
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  background: var(--bw-cream-subtle);
  color: var(--bw-ink);

  &:hover { border-color: var(--bw-primary); color: var(--bw-primary); }
}
</style>

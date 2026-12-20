<template>
  <PageShell v-loading="detailLoading" :show-back="true">
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
      <div class="pagebordersection">
        <div class="pagebordersectionheading">
          <span>{{ isEdit ? 'Update Author' : 'Author Information' }}</span>
          <StatusTag :status="form.isFeatured ? 'positive' : 'info'" :label="form.isFeatured ? 'Featured' : 'Standard'" />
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
          <el-col :md="10" :sm="24" :xs="24"><el-form-item label="Name" prop="name"><AppInput v-model="form.name" /></el-form-item></el-col>
          <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Designation"><AppInput v-model="form.designation" placeholder="Author, Poet..." /></el-form-item></el-col>
          <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Featured on Homepage"><el-switch v-model="form.isFeatured" active-text="Yes" inactive-text="No" /></el-form-item></el-col>
          <el-col :md="12" :sm="24" :xs="24"><el-form-item label="Website"><AppInput v-model="form.websiteUrl" placeholder="https://..." /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="Biography"><AppInput v-model="form.bio" type="textarea" :rows="5" /></el-form-item></el-col>
        </el-row>
      </div>
      <div class="actions-centered">
        <RouterLink to="/authors"><AppButton variant="neutral"><ArrowLeft :size="15" style="margin-right: 6px" /> Cancel</AppButton></RouterLink>
        <AppButton variant="primary" :loading="saving" @click="submit"><CheckCircle2 :size="15" style="margin-right: 6px" /> {{ isEdit ? 'Update Author' : 'Create Author' }}</AppButton>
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
import AppAvatar from '@/components/Avatar/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'

defineOptions({ name: 'AuthorCreate' })
const route = useRoute()
const router = useRouter()
const formRef = ref<FormInstance>()
const authorId = computed(() => String(route.params.id || ''))
const isEdit = computed(() => Boolean(authorId.value))
const detailLoading = ref(false)
const saving = ref(false)
const file = ref<File | null>(null)
const preview = ref('')
const form = reactive({ name: '', designation: '', bio: '', websiteUrl: '', isFeatured: false })
const rules = { name: [{ required: true, message: 'Name is required', trigger: 'blur' }] }

function onFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  file.value = f
  preview.value = URL.createObjectURL(f)
}

async function submit() {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) return
  saving.value = true
  try {
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)))
    if (file.value) fd.append('profileImage', file.value)
    if (isEdit.value) await adminApi(`/authors/${authorId.value}`, { method: 'PATCH', body: fd })
    else await adminApi('/authors', { method: 'POST', body: fd })
    ElMessage.success(isEdit.value ? 'Author updated' : 'Author created')
    router.push('/authors')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Save failed')
  } finally { saving.value = false }
}

onMounted(async () => {
  if (!isEdit.value) return
  detailLoading.value = true
  try {
    const res = await adminApi<{ data: any }>(`/authors/${authorId.value}`)
    Object.assign(form, {
      name: res.data.name || '',
      designation: res.data.designation || '',
      bio: res.data.bio || '',
      websiteUrl: res.data.websiteUrl || '',
      isFeatured: Boolean(res.data.isFeatured),
    })
    preview.value = res.data.profileImage?.url || ''
  } finally { detailLoading.value = false }
})
</script>

<style scoped>
.bw-pick-btn { padding: 8px 14px; border: 1px solid var(--bw-border); border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: 500; background: #fff; }
.bw-pick-btn:hover { border-color: var(--bw-primary); color: var(--bw-primary); }
</style>

<template>
  <PageShell :show-back="true">
    <section v-loading="loading">
      <el-form label-position="top">
        <div class="pagebordersection">
          <div class="pagebordersectionheading">
            <span>Enquiry Details</span>
            <StatusTag :status="mapStatus(enquiry.status)" :label="(enquiry.status || 'new').replace(/_/g, ' ')" />
          </div>

          <el-row :gutter="20">
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Author Name"><span class="view-large-content">{{ enquiry.authorName || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Email"><span class="view-value">{{ enquiry.email || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Phone"><span class="view-value">{{ enquiry.phone || 'NA' }}</span></el-form-item></el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Book Title"><span class="view-value">{{ enquiry.bookTitle || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Genre"><span class="view-value">{{ enquiry.genre || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Manuscript Stage"><span class="view-value">{{ enquiry.manuscriptStatus || 'NA' }}</span></el-form-item></el-col>
          </el-row>

          <el-form-item label="Requested Services">
            <span class="view-value">{{ Array.isArray(enquiry.services) ? enquiry.services.join(', ') : (enquiry.services || 'NA') }}</span>
          </el-form-item>

          <el-form-item label="Message">
            <span class="view-value" style="white-space: pre-line; font-weight: 400">{{ enquiry.message || 'NA' }}</span>
          </el-form-item>
        </div>

        <div class="pagebordersection">
          <div class="pagebordersectionheading"><span>Status &amp; Internal Notes</span></div>
          <el-row :gutter="20">
            <el-col :md="8" :sm="12" :xs="24">
              <el-form-item label="Enquiry Status">
                <AppSelect v-model="form.status" :options="statusOptions" :disabled="!auth.can('enquiries', 'edit')" />
              </el-form-item>
            </el-col>
            <el-col :md="16" :sm="24" :xs="24">
              <el-form-item label="Admin Notes">
                <AppInput v-model="form.adminNotes" type="textarea" :rows="4" :disabled="!auth.can('enquiries', 'edit')" placeholder="Record follow-up calls, package quoted, or next steps..." />
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <div class="pagebordersection">
          <div class="pagebordersectionheading"><span>Record Information</span></div>
          <el-row :gutter="20">
            <el-col :md="12" :sm="12" :xs="24"><el-form-item label="Received At"><span class="view-value">{{ formatDateTime(enquiry.createdAt) }}</span></el-form-item></el-col>
            <el-col :md="12" :sm="12" :xs="24"><el-form-item label="Updated At"><span class="view-value">{{ formatDateTime(enquiry.updatedAt) }}</span></el-form-item></el-col>
          </el-row>
        </div>

        <div class="actions-centered">
          <RouterLink to="/enquiries"><AppButton variant="neutral"><ArrowLeft :size="15" style="margin-right: 6px" /> Back</AppButton></RouterLink>
          <AppButton v-if="auth.can('enquiries', 'edit')" variant="primary" :loading="saving" @click="saveUpdate">Save Notes</AppButton>
        </div>
      </el-form>
    </section>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { adminApi } from '@/api/client'
import { formatDateTime } from '@/utils/format'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'
import AppButton from '@/components/Button/index.vue'
import AppInput from '@/components/Input/index.vue'
import AppSelect from '@/components/Select/index.vue'

defineOptions({ name: 'EnquiriesView' })

const route = useRoute()
const auth = useAdminAuthStore()
const loading = ref(true)
const saving = ref(false)
const enquiry = ref<any>({})
const form = reactive({ status: 'new', adminNotes: '' })

const statusOptions = [
  { label: 'New', value: 'new' },
  { label: 'Contacted', value: 'contacted' },
  { label: 'In Discussion', value: 'in_discussion' },
  { label: 'Closed', value: 'closed' },
]

function mapStatus(s: string) {
  if (s === 'closed') return 'positive'
  if (s === 'new') return 'info'
  return 'pending'
}

async function fetchDetail() {
  loading.value = true
  try {
    const res = await adminApi<{ data: any }>(`/enquiries/${route.params.id}`)
    enquiry.value = res.data || {}
    form.status = enquiry.value.status || 'new'
    form.adminNotes = enquiry.value.adminNotes || ''
  } catch (err: any) {
    ElMessage.error(err?.message || 'Failed to load enquiry')
  } finally {
    loading.value = false
  }
}

async function saveUpdate() {
  saving.value = true
  try {
    const res = await adminApi<{ data: any }>(`/enquiries/${route.params.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: form.status, adminNotes: form.adminNotes }),
    })
    enquiry.value = res.data || enquiry.value
    ElMessage.success('Enquiry updated')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Update failed')
  } finally {
    saving.value = false
  }
}

onMounted(fetchDetail)
</script>

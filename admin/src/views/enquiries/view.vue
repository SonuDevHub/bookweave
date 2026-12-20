<template>
  <PageShell :show-back="true">
    <section v-loading="loading">
      <el-form label-position="top">
        <div class="pagebordersection">
          <div class="pagebordersectionheading">
            <span>Author Details</span>
            <StatusTag :status="mapStatus(enquiry.status)" :label="(enquiry.status || 'new').replace(/[-_]/g, ' ')" />
          </div>

          <el-row :gutter="20">
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Author Name"><span class="view-large-content">{{ enquiry.authorName || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Email"><span class="view-value">{{ enquiry.email || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Phone / WhatsApp"><span class="view-value">{{ enquiry.phone || 'NA' }}</span></el-form-item></el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="City &amp; Country"><span class="view-value">{{ enquiry.city || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="16" :sm="12" :xs="24">
              <el-form-item label="Website / Social Profile">
                <a v-if="enquiry.websiteOrSocial" :href="enquiry.websiteOrSocial" target="_blank" rel="noopener noreferrer" class="view-value" style="color: var(--bw-primary)">{{ enquiry.websiteOrSocial }}</a>
                <span v-else class="view-value">NA</span>
              </el-form-item>
            </el-col>
          </el-row>

          <el-form-item v-if="enquiry.authorBio" label="Short Author Bio">
            <span class="view-value" style="white-space: pre-line; font-weight: 400">{{ enquiry.authorBio }}</span>
          </el-form-item>
        </div>

        <div class="pagebordersection">
          <div class="pagebordersectionheading"><span>Book &amp; Publishing Details</span></div>
          <el-row :gutter="20">
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Book Title"><span class="view-value">{{ enquiry.bookTitle || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Genre"><span class="view-value">{{ enquiry.genre || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Language"><span class="view-value">{{ languageLabel(enquiry.language) }}</span></el-form-item></el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Manuscript Stage"><span class="view-value">{{ enquiry.manuscriptStatus || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Estimated Pages"><span class="view-value">{{ enquiry.estimatedPages || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Publishing Format"><span class="view-value">{{ enquiry.publishingGoal || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="6" :sm="12" :xs="24"><el-form-item label="ISBN Status"><span class="view-value">{{ enquiry.isbnStatus || 'NA' }}</span></el-form-item></el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Target Launch Timeline"><span class="view-value">{{ enquiry.targetLaunchTimeline || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="16" :sm="12" :xs="24">
              <el-form-item label="Requested Services">
                <span class="view-value">{{ Array.isArray(enquiry.services) && enquiry.services.length ? enquiry.services.join(', ') : 'NA' }}</span>
              </el-form-item>
            </el-col>
          </el-row>

          <el-form-item label="Project Details / Message">
            <span class="view-value" style="white-space: pre-line; font-weight: 400">{{ enquiry.message || 'NA' }}</span>
          </el-form-item>
        </div>

        <div class="pagebordersection">
          <div class="pagebordersectionheading"><span>Author Onboarding</span></div>
          <el-row :gutter="20">
            <el-col :md="12" :sm="24" :xs="24">
              <el-form-item label="User / Author Account">
                <div v-if="convertedUser" style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap">
                  <StatusTag status="positive" label="Created" />
                  <span class="view-value">{{ convertedUser.name }} ({{ convertedUser.email }})</span>
                  <RouterLink v-if="auth.can('users', 'view')" :to="`/users/view/${convertedUser._id}`">
                    <AppButton size="small" variant="outline">View User</AppButton>
                  </RouterLink>
                </div>
                <div v-else style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap">
                  <span class="bw-muted" style="font-size: 13.5px">No account created yet.</span>
                  <RouterLink v-if="auth.can('users', 'create') && enquiry._id" :to="`/users/create?enquiryId=${enquiry._id}`">
                    <AppButton size="small" variant="primary"><UserPlus :size="14" style="margin-right: 5px" /> Create Author Account</AppButton>
                  </RouterLink>
                </div>
              </el-form-item>
            </el-col>

            <el-col :md="12" :sm="24" :xs="24">
              <el-form-item label="Book Record">
                <div v-if="convertedBook" style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap">
                  <StatusTag status="positive" :label="(convertedBook.publishingStatus || 'draft').replace(/_/g, ' ')" />
                  <span class="view-value">{{ convertedBook.title }}</span>
                  <RouterLink v-if="auth.can('books', 'view')" :to="`/books/view/${convertedBook._id}`">
                    <AppButton size="small" variant="outline">View Book</AppButton>
                  </RouterLink>
                </div>
                <div v-else style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap">
                  <span class="bw-muted" style="font-size: 13.5px">No book created yet.</span>
                  <RouterLink v-if="auth.can('books', 'create') && enquiry._id" :to="`/books/create?enquiryId=${enquiry._id}`">
                    <AppButton size="small" variant="outline"><BookPlus :size="14" style="margin-right: 5px" /> Create Book</AppButton>
                  </RouterLink>
                </div>
              </el-form-item>
            </el-col>
          </el-row>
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
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, BookPlus, UserPlus } from 'lucide-vue-next'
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

const convertedUser = computed(() =>
  enquiry.value?.convertedUserId && typeof enquiry.value.convertedUserId === 'object'
    ? enquiry.value.convertedUserId
    : null
)
const convertedBook = computed(() =>
  enquiry.value?.convertedBookId && typeof enquiry.value.convertedBookId === 'object'
    ? enquiry.value.convertedBookId
    : null
)

const statusOptions = [
  { label: 'New', value: 'new' },
  { label: 'In Progress', value: 'in-progress' },
  { label: 'Contacted', value: 'contacted' },
  { label: 'Closed', value: 'closed' },
]

function languageLabel(code?: string) {
  if (code === 'hi') return 'Hindi'
  if (code === 'other') return 'Other'
  return 'English'
}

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
    enquiry.value = { ...enquiry.value, ...(res.data || {}), convertedUserId: enquiry.value.convertedUserId, convertedBookId: enquiry.value.convertedBookId }
    ElMessage.success('Enquiry updated')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Update failed')
  } finally {
    saving.value = false
  }
}

onMounted(fetchDetail)
</script>

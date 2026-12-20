<template>
  <PageShell :show-back="true">
    <section v-loading="loading">
      <el-form label-position="top">
        <div class="pagebordersection">
          <div class="pagebordersectionheading">
            <span>Review Details</span>
            <StatusTag :status="mapStatus(review.status)" :label="review.status || 'pending'" />
          </div>

          <el-row :gutter="20" style="align-items: center">
            <el-col :md="12" :sm="12" :xs="24">
              <div style="display: flex; align-items: center; gap: 14px; margin-bottom: 14px">
                <AppAvatar :name="review.userId?.name || 'R'" :src="review.userId?.profileImage?.url" :color="review.userId?.avatarColor" size="lg" />
                <div>
                  <div class="view-large-content">{{ review.userId?.name || 'Reader' }}</div>
                  <div class="bw-muted" style="font-size: 13px">{{ review.userId?.email || 'NA' }}</div>
                </div>
              </div>
            </el-col>
            <el-col :md="12" :sm="12" :xs="24">
              <div class="frightupdatebtn">
                <AppButton v-if="auth.can('reviews', 'approve') && review.status !== 'approved'" variant="primary" :loading="saving" @click="moderate('approved')">
                  <Check :size="15" style="margin-right: 5px" /> Approve
                </AppButton>
                <AppButton v-if="auth.can('reviews', 'approve') && review.status !== 'hidden'" variant="outline" :loading="saving" @click="moderate('hidden')">
                  <EyeOff :size="15" style="margin-right: 5px" /> Hide
                </AppButton>
                <AppButton v-if="auth.can('reviews', 'delete')" variant="danger" @click="removeReview">
                  <Trash2 :size="15" style="margin-right: 5px" /> Delete
                </AppButton>
              </div>
            </el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :md="8" :sm="12" :xs="24">
              <el-form-item label="Book">
                <div style="display: flex; align-items: center; gap: 10px">
                  <img v-if="review.bookId?.coverImage?.url" :src="review.bookId.coverImage.url" style="width: 34px; height: 50px; object-fit: cover; border-radius: 4px; border: 1px solid var(--bw-border)" />
                  <RouterLink v-if="review.bookId?._id" :to="`/books/view/${review.bookId._id}`" style="color: var(--bw-primary); font-weight: 600">
                    {{ review.bookId.title }}
                  </RouterLink>
                  <span v-else class="view-value">NA</span>
                </div>
              </el-form-item>
            </el-col>
            <el-col :md="5" :sm="12" :xs="24">
              <el-form-item label="Rating">
                <span style="color: #b47b21; font-size: 16px; font-weight: 700">★ {{ review.rating || 0 }} / 5</span>
              </el-form-item>
            </el-col>
            <el-col :md="5" :sm="12" :xs="24">
              <el-form-item label="Purchase Verification">
                <StatusTag :status="review.isVerifiedPurchase ? 'positive' : 'info'" :label="review.isVerifiedPurchase ? 'Verified Purchase' : 'Standard'" />
              </el-form-item>
            </el-col>
            <el-col :md="6" :sm="12" :xs="24">
              <el-form-item label="Helpful Votes / Reports">
                <span class="view-value bw-tabular">
                  {{ (review.helpfulUserIds || []).length }} helpful · {{ review.reportCount || 0 }} reports
                </span>
              </el-form-item>
            </el-col>
          </el-row>

          <el-form-item label="Review Headline">
            <span class="view-large-content">{{ review.title || '—' }}</span>
          </el-form-item>

          <el-form-item label="Review Content">
            <span class="view-value" style="white-space: pre-line; font-weight: 400; line-height: 1.65">{{ review.body || 'NA' }}</span>
          </el-form-item>
        </div>

        <div v-if="auth.can('reviews', 'approve')" class="pagebordersection">
          <div class="pagebordersectionheading"><span>Moderation Note</span></div>
          <el-form-item label="Internal Moderation Note">
            <AppInput v-model="moderationNote" type="textarea" :rows="3" placeholder="Optional reason for approval or hiding..." />
          </el-form-item>
          <div class="actions-centered" style="justify-content: flex-start; margin-top: 8px; margin-bottom: 0">
            <AppButton variant="primary" size="small" :loading="saving" @click="moderate(review.status || 'approved')">Save Note</AppButton>
          </div>
        </div>

        <div class="pagebordersection">
          <div class="pagebordersectionheading"><span>Record Information</span></div>
          <el-row :gutter="20">
            <el-col :md="12" :sm="12" :xs="24"><el-form-item label="Created At"><span class="view-value">{{ formatDateTime(review.createdAt) }}</span></el-form-item></el-col>
            <el-col :md="12" :sm="12" :xs="24"><el-form-item label="Updated At"><span class="view-value">{{ formatDateTime(review.updatedAt) }}</span></el-form-item></el-col>
          </el-row>
        </div>

        <div class="actions-centered">
          <RouterLink to="/reviews"><AppButton variant="neutral"><ArrowLeft :size="15" style="margin-right: 6px" /> Back</AppButton></RouterLink>
        </div>
      </el-form>
    </section>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Check, EyeOff, Trash2 } from 'lucide-vue-next'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminApi } from '@/api/client'
import { formatDateTime } from '@/utils/format'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import AppAvatar from '@/components/Avatar/index.vue'
import AppButton from '@/components/Button/index.vue'
import AppInput from '@/components/Input/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'

defineOptions({ name: 'ReviewDetailView' })

const route = useRoute()
const router = useRouter()
const auth = useAdminAuthStore()
const loading = ref(true)
const saving = ref(false)
const review = ref<any>({})
const moderationNote = ref('')

function mapStatus(s: string) {
  if (s === 'approved') return 'positive'
  if (s === 'hidden') return 'negative'
  return 'pending'
}

async function fetchDetail() {
  loading.value = true
  try {
    const res = await adminApi<{ data: any }>(`/reviews/${route.params.id}`)
    review.value = res.data || {}
    moderationNote.value = review.value.moderationNote || ''
  } catch (err: any) {
    ElMessage.error(err?.message || 'Failed to load review')
    router.push('/reviews')
  } finally {
    loading.value = false
  }
}

async function moderate(status: string) {
  saving.value = true
  try {
    await adminApi(`/reviews/${route.params.id}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify({ status, moderationNote: moderationNote.value }),
    })
    ElMessage.success('Review updated')
    await fetchDetail()
  } catch (err: any) {
    ElMessage.error(err?.message || 'Update failed')
  } finally {
    saving.value = false
  }
}

async function removeReview() {
  try {
    await ElMessageBox.confirm('Delete this review permanently?', 'Confirm Delete', {
      type: 'warning',
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
    })
    await adminApi(`/reviews/${route.params.id}`, { method: 'DELETE' })
    ElMessage.success('Review deleted')
    router.push('/reviews')
  } catch (err: any) {
    if (err !== 'cancel' && err?.message) ElMessage.error(err.message)
  }
}

onMounted(fetchDetail)
</script>

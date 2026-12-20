<template>
  <PageShell :show-back="true">
    <TabsPanel v-model="activeTab">
      <el-tab-pane label="Book Details" name="details">
        <section v-loading="loading">
          <el-form label-position="top">
            <div class="pagebordersection">
              <div class="pagebordersectionheading">
                <span>Book Information</span>
                <StatusTag :status="book.isPublished ? 'positive' : 'pending'" :label="(book.publishingStatus || 'draft').replace(/_/g, ' ')" />
              </div>

              <el-row :gutter="20">
                <el-col :md="12" :sm="12" :xs="24">
                  <el-form-item label="Cover">
                    <img v-if="book.coverImage?.url" :src="book.coverImage.url" style="width: 78px; height: 116px; object-fit: cover; border-radius: 6px; border: 1px solid var(--bw-border)" />
                  </el-form-item>
                </el-col>
                <el-col :md="12" :sm="12" :xs="24">
                  <div class="frightupdatebtn">
                    <AppButton v-if="auth.can('books', 'approve')" variant="outline" @click="openReviewModal">
                      <CheckCircle2 :size="15" style="margin-right: 5px" /> Review Decision
                    </AppButton>
                    <RouterLink v-if="auth.can('books', 'edit')" :to="`/books/edit/${book._id}`">
                      <AppButton variant="primary"><Pencil :size="15" style="margin-right: 5px" /> Update</AppButton>
                    </RouterLink>
                  </div>
                </el-col>
              </el-row>

              <el-row :gutter="20">
                <el-col :md="8" :sm="24" :xs="24">
                  <el-form-item label="Title"><span class="view-large-content">{{ book.title || 'NA' }}</span></el-form-item>
                </el-col>
                <el-col :md="5" :sm="12" :xs="24">
                  <el-form-item label="Author"><span class="view-value">{{ book.author || 'NA' }}</span></el-form-item>
                </el-col>
                <el-col :md="7" :sm="12" :xs="24">
                  <el-form-item label="Genres">
                    <div v-if="bookGenres.length" class="bw-genre-chips">
                      <span v-for="g in bookGenres" :key="g" class="bw-genre-chip">{{ g }}</span>
                    </div>
                    <span v-else class="view-value">NA</span>
                  </el-form-item>
                </el-col>
                <el-col :md="4" :sm="12" :xs="24">
                  <el-form-item label="Price"><span class="view-value bw-tabular">{{ book.isFree ? 'Free' : formatMoney(book.priceMinor) }}</span></el-form-item>
                </el-col>
              </el-row>

              <el-row :gutter="20">
                <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Slug"><span class="code-badge">{{ book.slug || 'NA' }}</span></el-form-item></el-col>
                <el-col :md="6" :sm="12" :xs="24"><el-form-item label="ISBN"><span class="view-value">{{ book.isbn || 'NA' }}</span></el-form-item></el-col>
                <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Royalty Rate"><span class="view-value">{{ book.royaltyRatePercent ?? 70 }}%</span></el-form-item></el-col>
                <el-col :md="6" :sm="12" :xs="24"><el-form-item label="PDF eBook"><span class="view-value">{{ book.ebookFile?.originalName || 'Not uploaded' }}</span></el-form-item></el-col>
              </el-row>

              <el-form-item label="Synopsis"><span class="view-value" style="white-space: pre-line; font-weight: 400">{{ book.description || 'NA' }}</span></el-form-item>
            </div>

            <div class="pagebordersection">
              <div class="pagebordersectionheading"><span>Record Information</span></div>
              <el-row :gutter="20">
                <el-col :md="12" :sm="12" :xs="24"><el-form-item label="Created At"><span class="view-value">{{ formatDateTime(book.createdAt) }}</span></el-form-item></el-col>
                <el-col :md="12" :sm="12" :xs="24"><el-form-item label="Updated At"><span class="view-value">{{ formatDateTime(book.updatedAt) }}</span></el-form-item></el-col>
              </el-row>
            </div>

            <div class="actions-centered">
              <RouterLink to="/books"><AppButton variant="neutral"><ArrowLeft :size="15" style="margin-right: 6px" /> Back</AppButton></RouterLink>
            </div>
          </el-form>
        </section>
      </el-tab-pane>

      <el-tab-pane :label="`Revenue Entries (${(book.revenueEntries || []).length})`" name="revenue" lazy>
        <DataTable :data="book.revenueEntries || []" :columns="revCols" :show-pagination="false">
          <template #author="{ row }">{{ row.authorId?.name || 'NA' }}</template>
          <template #gross="{ row }">{{ formatMoney(row.grossAmountMinor, row.currency) }}</template>
          <template #royalty="{ row }"><strong style="color: var(--bw-primary)">{{ formatMoney(row.royaltyAmountMinor, row.currency) }}</strong></template>
          <template #status="{ row }"><StatusTag :status="row.status === 'paid' ? 'positive' : 'pending'" :label="row.status" /></template>
        </DataTable>
      </el-tab-pane>

      <el-tab-pane :label="`Reviews (${(book.reviews || []).length})`" name="reviews" lazy>
        <DataTable :data="book.reviews || []" :columns="reviewCols" :show-pagination="false">
          <template #user="{ row }">{{ row.userId?.name || 'Reader' }}</template>
          <template #verified="{ row }"><StatusTag :status="row.isVerifiedPurchase ? 'positive' : 'info'" :label="row.isVerifiedPurchase ? 'Verified' : 'Standard'" /></template>
        </DataTable>
      </el-tab-pane>
    </TabsPanel>

    <FormModal v-model="reviewModal" title="Update Publishing Status" width="460px">
      <el-form label-position="top">
        <el-form-item label="Status">
          <AppSelect v-model="reviewForm.publishingStatus" :options="decisionOptions" />
        </el-form-item>
        <el-form-item label="Editorial Notes (sent to author)">
          <AppInput v-model="reviewForm.reviewNotes" type="textarea" :rows="4" />
        </el-form-item>
      </el-form>
      <template #footer>
        <AppButton variant="neutral" size="small" @click="reviewModal = false">Cancel</AppButton>
        <AppButton variant="primary" size="small" :loading="savingDecision" @click="saveDecision">Confirm</AppButton>
      </template>
    </FormModal>
  </PageShell>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, CheckCircle2, Pencil } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { adminApi, formatMoney } from '@/api/client'
import { formatDateTime } from '@/utils/format'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import TabsPanel from '@/components/TabsPanel/index.vue'
import DataTable from '@/components/DataTable/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'
import AppButton from '@/components/Button/index.vue'
import AppSelect from '@/components/Select/index.vue'
import AppInput from '@/components/Input/index.vue'
import FormModal from '@/components/FormModal/index.vue'

defineOptions({ name: 'BookView' })

const route = useRoute()
const auth = useAdminAuthStore()
const activeTab = ref('details')
const loading = ref(true)
const book = ref<any>({})
const bookGenres = computed<string[]>(() => {
  if (Array.isArray(book.value?.genres) && book.value.genres.length) return book.value.genres.filter(Boolean)
  if (book.value?.genre) return [String(book.value.genre)]
  return []
})
const reviewModal = ref(false)
const savingDecision = ref(false)
const reviewForm = reactive({ publishingStatus: 'published', reviewNotes: '' })

const decisionOptions = [
  { label: 'Published (Live)', value: 'published' },
  { label: 'Approved', value: 'approved' },
  { label: 'Under Review', value: 'under_review' },
  { label: 'Changes Requested', value: 'changes_requested' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Draft', value: 'draft' },
]

const revCols = [
  { label: 'Month', prop: 'periodMonth', width: 110, align: 'center' as const },
  { label: 'Author', slot: 'author', minWidth: 140 },
  { label: 'Channel', prop: 'channel', width: 130 },
  { label: 'Units', prop: 'unitsSold', width: 80, align: 'center' as const },
  { label: 'Gross', slot: 'gross', width: 120, align: 'center' as const },
  { label: 'Royalty', slot: 'royalty', width: 120, align: 'center' as const },
  { label: 'Status', slot: 'status', width: 120, align: 'center' as const },
]

const reviewCols = [
  { label: 'Reader', slot: 'user', minWidth: 140 },
  { label: 'Rating', prop: 'rating', width: 80, align: 'center' as const },
  { label: 'Review', prop: 'body', minWidth: 240, showOverflowTooltip: true },
  { label: 'Purchase', slot: 'verified', width: 110, align: 'center' as const },
]

function openReviewModal() {
  reviewForm.publishingStatus = book.value.publishingStatus || 'published'
  reviewForm.reviewNotes = book.value.reviewNotes || ''
  reviewModal.value = true
}

async function saveDecision() {
  savingDecision.value = true
  try {
    await adminApi(`/books/${book.value._id}/status`, { method: 'PATCH', body: JSON.stringify(reviewForm) })
    ElMessage.success('Book status updated')
    reviewModal.value = false
    await load()
  } catch (err: any) {
    ElMessage.error(err?.message || 'Failed')
  } finally {
    savingDecision.value = false
  }
}

async function load() {
  loading.value = true
  try {
    const res = await adminApi<{ data: any }>(`/books/${route.params.id}`)
    book.value = res.data || {}
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style scoped lang="scss">
.bw-genre-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.bw-genre-chip {
  display: inline-flex;
  align-items: center;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  color: var(--bw-primary);
  background: var(--bw-cream-subtle);
  border: 1px solid var(--bw-border);
}
</style>

<template>
  <PageShell v-loading="detailLoading" :show-back="true">
    <el-form label-position="top">
      <div class="pagebordersection">
        <div class="pagebordersectionheading">
          <span>{{ isEdit ? 'Update Revenue Entry' : 'Add Revenue Entry' }}</span>
          <StatusTag :status="form.status === 'paid' ? 'positive' : 'pending'" :label="form.status.replace(/_/g, ' ')" />
        </div>
        <el-row :gutter="20">
          <el-col :md="12" :xs="24"><el-form-item label="Author" required><AppSelect v-model="form.authorId" :options="authorOptions" filterable /></el-form-item></el-col>
          <el-col :md="12" :xs="24"><el-form-item label="Book" required><AppSelect v-model="form.bookId" :options="bookOptions" filterable @change="onBookPicked" /></el-form-item></el-col>
          <el-col :md="6" :xs="12"><el-form-item label="Period (YYYY-MM)"><AppInput v-model="form.periodMonth" placeholder="2026-12" /></el-form-item></el-col>
          <el-col :md="6" :xs="12"><el-form-item label="Channel"><AppSelect v-model="form.channel" :options="channelOptions" /></el-form-item></el-col>
          <el-col :md="6" :xs="12"><el-form-item label="Units Sold"><el-input-number v-model="form.unitsSold" :min="0" class="w-100" /></el-form-item></el-col>
          <el-col :md="6" :xs="12"><el-form-item label="Currency"><AppSelect v-model="form.currency" :options="['INR', 'USD', 'EUR', 'GBP']" /></el-form-item></el-col>
          <el-col :md="8" :xs="12"><el-form-item label="Gross Sales Amount"><el-input-number v-model="form.grossAmount" :min="0" :precision="2" class="w-100" /></el-form-item></el-col>
          <el-col :md="8" :xs="12"><el-form-item label="Royalty Rate (%)"><el-input-number v-model="form.royaltyRatePercent" :min="0" :max="100" class="w-100" /></el-form-item></el-col>
          <el-col :md="8" :xs="24"><el-form-item label="Status"><AppSelect v-model="form.status" :options="statusOptions" /></el-form-item></el-col>
          <el-col :span="24">
            <p style="margin: 0 0 12px; font-size: 14px; color: var(--bw-primary)">
              Calculated Author Royalty: <strong>{{ calculatedRoyalty }} {{ form.currency }}</strong>
            </p>
          </el-col>
          <el-col :span="24"><el-form-item label="Notes"><AppInput v-model="form.notes" type="textarea" :rows="3" /></el-form-item></el-col>
        </el-row>
      </div>
      <div class="actions-centered">
        <RouterLink to="/revenue"><AppButton variant="neutral"><ArrowLeft :size="15" style="margin-right: 6px" /> Cancel</AppButton></RouterLink>
        <AppButton variant="primary" :loading="saving" @click="submit"><CheckCircle2 :size="15" style="margin-right: 6px" /> {{ isEdit ? 'Update Entry' : 'Save Entry' }}</AppButton>
      </div>
    </el-form>
  </PageShell>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, CheckCircle2 } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { adminApi } from '@/api/client'
import PageShell from '@/components/PageShell/index.vue'
import AppButton from '@/components/Button/index.vue'
import AppInput from '@/components/Input/index.vue'
import AppSelect from '@/components/Select/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'

defineOptions({ name: 'RevenueCreate' })
const route = useRoute()
const router = useRouter()
const id = computed(() => String(route.params.id || ''))
const isEdit = computed(() => Boolean(id.value))
const detailLoading = ref(false)
const saving = ref(false)
const authorOptions = ref<any[]>([])
const bookOptions = ref<any[]>([])
const booksRaw = ref<any[]>([])

const form = reactive({
  authorId: '',
  bookId: '',
  periodMonth: new Date().toISOString().slice(0, 7),
  channel: 'bookweave_pdf',
  unitsSold: 1,
  currency: 'INR',
  grossAmount: 0,
  royaltyRatePercent: 70,
  status: 'accrued',
  notes: '',
})

const channelOptions = [
  { label: 'BookWeave PDF', value: 'bookweave_pdf' },
  { label: 'Amazon', value: 'amazon' },
  { label: 'Flipkart', value: 'flipkart' },
  { label: 'Direct Print', value: 'direct_print' },
  { label: 'Other', value: 'other' },
]

const statusOptions = [
  { label: 'Accrued (Pending)', value: 'accrued' },
  { label: 'Included in Payout', value: 'included_in_payout' },
  { label: 'Paid', value: 'paid' },
]

const calculatedRoyalty = computed(() => (form.grossAmount * (form.royaltyRatePercent / 100)).toFixed(2))

function onBookPicked(bookId: string) {
  const book = booksRaw.value.find((b) => String(b._id) === String(bookId))
  if (book?.authorRef) {
    form.authorId = String(book.authorRef?._id || book.authorRef)
  }
}

async function submit() {
  if (!form.authorId || !form.bookId) return ElMessage.warning('Select author and book')
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(form.periodMonth)) {
    return ElMessage.warning('Period must be in YYYY-MM format (e.g. 2026-12)')
  }
  saving.value = true
  try {
    const payload = {
      authorId: form.authorId,
      bookId: form.bookId,
      periodMonth: form.periodMonth,
      channel: form.channel,
      unitsSold: Number(form.unitsSold),
      currency: form.currency,
      grossAmountMinor: Math.round(Number(form.grossAmount) * 100),
      royaltyRatePercent: Number(form.royaltyRatePercent),
      status: form.status,
      notes: form.notes,
    }
    if (isEdit.value) await adminApi(`/revenue/${id.value}`, { method: 'PATCH', body: JSON.stringify(payload) })
    else await adminApi('/revenue', { method: 'POST', body: JSON.stringify(payload) })
    ElMessage.success(isEdit.value ? 'Entry updated' : 'Entry added')
    router.push('/revenue')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Save failed')
  } finally { saving.value = false }
}

onMounted(async () => {
  detailLoading.value = true
  try {
    const [aRes, bRes] = await Promise.all([
      adminApi<{ data: any[] }>('/revenue/author-options'),
      adminApi<{ data: any[] }>('/books?limit=200'),
    ])
    booksRaw.value = bRes.data || []
    authorOptions.value = (aRes.data || []).map((a) => ({ label: a.name, value: a._id }))
    bookOptions.value = booksRaw.value.map((b) => ({ label: b.title, value: b._id }))
    if (isEdit.value) {
      const res = await adminApi<{ data: any }>(`/revenue/${id.value}`)
      const d = res.data
      Object.assign(form, {
        authorId: d.authorId?._id || d.authorId,
        bookId: d.bookId?._id || d.bookId,
        periodMonth: d.periodMonth,
        channel: d.channel,
        unitsSold: d.unitsSold,
        currency: d.currency,
        grossAmount: d.grossAmountMinor / 100,
        royaltyRatePercent: d.royaltyRatePercent,
        status: d.status,
        notes: d.notes || '',
      })
    } else {
      form.bookId = bookOptions.value[0]?.value || ''
      if (form.bookId) onBookPicked(form.bookId)
      if (!form.authorId) form.authorId = authorOptions.value[0]?.value || ''
    }
  } finally { detailLoading.value = false }
})
</script>

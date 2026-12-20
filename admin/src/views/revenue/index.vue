<template>
  <PageShell>
    <TabsPanel v-model="activeTab">
      <el-tab-pane label="Revenue Ledger" name="ledger">
        <div class="filter-bar-oneline">
          <AppInput v-model="listQuery.search" class="filter-search" placeholder="Search author, book, month, or notes..." clearable @input="handleLedgerSearch">
            <template #prefix><Search :size="15" /></template>
          </AppInput>
          <AppSelect v-model="listQuery.status" class="filter-select" placeholder="Status" :options="statusOptions" clearable @change="() => { listQuery.page = 1; fetchLedger() }" />
          <AppInput v-model="listQuery.periodMonth" class="filter-select" placeholder="YYYY-MM" clearable @change="() => { listQuery.page = 1; fetchLedger() }" />
          <div class="filter-btn-link" style="gap: 8px">
            <a v-if="auth.can('revenue', 'export')" href="/admin/api/revenue/export" target="_blank" rel="noopener">
              <AppButton variant="neutral"><Download :size="14" style="margin-right: 5px" /> Export CSV</AppButton>
            </a>
            <RouterLink v-if="auth.can('revenue', 'create')" to="/revenue/create">
              <AppButton variant="primary"><Plus :size="15" style="margin-right: 5px" /> Add Revenue</AppButton>
            </RouterLink>
          </div>
        </div>

        <DataTable :data="entries" :columns="ledgerCols" :loading="loading" :current-page="listQuery.page" :page-size="listQuery.limit" :total="total" @current-change="(p: number) => { listQuery.page = p; fetchLedger() }" @size-change="(s: number) => { listQuery.limit = s; listQuery.page = 1; fetchLedger() }">
          <template #author="{ row }"><span class="bw-cell-ellipsis" :title="row.authorId?.name || 'NA'">{{ row.authorId?.name || 'NA' }}</span></template>
          <template #book="{ row }"><span class="bw-cell-ellipsis" :title="row.bookId?.title || 'NA'">{{ row.bookId?.title || 'NA' }}</span></template>
          <template #gross="{ row }"><span class="bw-tabular">{{ formatMoney(row.grossAmountMinor, row.currency) }}</span></template>
          <template #royalty="{ row }"><span class="bw-cell-ellipsis" :title="`${formatMoney(row.royaltyAmountMinor, row.currency)} (${row.royaltyRatePercent}%)`"><strong class="bw-tabular" style="color: var(--bw-primary)">{{ formatMoney(row.royaltyAmountMinor, row.currency) }}</strong> <small class="bw-muted">({{ row.royaltyRatePercent }}%)</small></span></template>
          <template #status="{ row }"><StatusTag :status="row.status === 'paid' ? 'positive' : 'pending'" :label="row.status.replace(/_/g, ' ')" /></template>
          <template #actions="{ row }">
            <div class="actions-group">
              <RouterLink v-if="auth.can('revenue', 'edit')" :to="`/revenue/edit/${row._id}`"><AppButton size="small" variant="primary" class="table-icon-btn"><Pencil :size="14" /></AppButton></RouterLink>
              <RouterLink :to="`/revenue/view/${row._id}`"><AppButton size="small" variant="outline" class="table-icon-btn"><Eye :size="14" /></AppButton></RouterLink>
              <AppButton v-if="auth.can('revenue', 'delete')" size="small" variant="danger" class="table-icon-btn" @click="removeEntry(row)"><Trash2 :size="14" /></AppButton>
            </div>
          </template>
        </DataTable>
      </el-tab-pane>

      <el-tab-pane label="Author Payouts" name="payouts" lazy>
        <div class="filter-bar-oneline">
          <AppInput v-model="payoutQuery.search" class="filter-search" placeholder="Search payout #, author, period, or reference..." clearable @input="handlePayoutSearch">
            <template #prefix><Search :size="15" /></template>
          </AppInput>
          <AppSelect v-model="payoutQuery.status" class="filter-select" placeholder="Status" :options="payoutStatusOptions" clearable @change="fetchPayouts" />
          <div class="filter-btn-link">
            <AppButton v-if="auth.can('payouts', 'create')" variant="primary" @click="openPayoutModal()">
              <Plus :size="15" style="margin-right: 5px" /> Record Payout
            </AppButton>
          </div>
        </div>
        <DataTable :data="payouts" :columns="payoutCols" :show-pagination="false">
          <template #author="{ row }"><span class="bw-cell-ellipsis" :title="row.authorId?.name || 'NA'">{{ row.authorId?.name || 'NA' }}</span></template>
          <template #amount="{ row }"><strong>{{ formatMoney(row.amountMinor, row.currency) }}</strong></template>
          <template #status="{ row }"><StatusTag :status="row.status === 'paid' ? 'positive' : 'info'" :label="row.status" /></template>
          <template #date="{ row }">{{ formatShortDate(row.paidAt || row.createdAt) }}</template>
          <template #actions="{ row }">
            <div class="actions-group">
              <AppButton
                v-if="auth.can('payouts', 'edit')"
                size="small"
                variant="primary"
                class="table-icon-btn"
                title="Edit Payout"
                @click="openPayoutModal(row)"
              >
                <Pencil :size="14" />
              </AppButton>
              <AppButton
                v-if="auth.can('payouts', 'delete')"
                size="small"
                variant="danger"
                class="table-icon-btn"
                :disabled="row.status === 'paid'"
                :title="row.status === 'paid' ? 'Paid payouts cannot be deleted' : 'Delete Payout'"
                @click="removePayout(row)"
              >
                <Trash2 :size="14" />
              </AppButton>
            </div>
          </template>
        </DataTable>
      </el-tab-pane>
    </TabsPanel>

    <FormModal v-model="payoutModal" :title="editingPayoutId ? 'Edit Author Payout' : 'Record Author Payout'" width="500px">
      <el-form label-position="top">
        <el-form-item label="Author" required><AppSelect v-model="payoutForm.authorId" :options="authorOptions" filterable /></el-form-item>
        <el-row :gutter="12">
          <el-col :span="12"><el-form-item label="Period Label" required><AppInput v-model="payoutForm.periodLabel" placeholder="Dec 2026" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item :label="`Amount (${payoutForm.currency})`" required><el-input-number v-model="payoutForm.amountRupees" :min="0.01" :precision="2" class="w-100" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="Method"><AppSelect v-model="payoutForm.method" :options="payoutMethodOptions" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="Status"><AppSelect v-model="payoutForm.status" :options="payoutStatusOptions" /></el-form-item></el-col>
        </el-row>
        <el-form-item label="UTR / Reference"><AppInput v-model="payoutForm.reference" placeholder="Transaction reference" /></el-form-item>
        <el-form-item label="Notes"><AppInput v-model="payoutForm.notes" type="textarea" :rows="2" placeholder="Optional settlement note" /></el-form-item>
      </el-form>
      <template #footer>
        <AppButton variant="neutral" size="small" @click="payoutModal = false">Cancel</AppButton>
        <AppButton variant="primary" size="small" :loading="savingPayout" @click="savePayout">
          {{ editingPayoutId ? 'Update Payout' : 'Save Payout' }}
        </AppButton>
      </template>
    </FormModal>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Download, Eye, Pencil, Plus, Search, Trash2 } from 'lucide-vue-next'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminApi, formatMoney } from '@/api/client'
import { formatShortDate } from '@/utils/format'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import TabsPanel from '@/components/TabsPanel/index.vue'
import DataTable from '@/components/DataTable/index.vue'
import AppInput from '@/components/Input/index.vue'
import AppSelect from '@/components/Select/index.vue'
import AppButton from '@/components/Button/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'
import FormModal from '@/components/FormModal/index.vue'

defineOptions({ name: 'RevenueIndex' })
const auth = useAdminAuthStore()
const activeTab = ref('ledger')
const loading = ref(false)
const entries = ref<any[]>([])
const payouts = ref<any[]>([])
const authorOptions = ref<any[]>([])
const total = ref(0)
const payoutModal = ref(false)
const editingPayoutId = ref('')
const savingPayout = ref(false)

let ledgerTimer: number | undefined
let payoutTimer: number | undefined

const listQuery = reactive({ page: 1, limit: 10, search: '', status: '', periodMonth: '' })
const payoutQuery = reactive({ search: '', status: '' })
const payoutForm = reactive({
  authorId: '',
  periodLabel: '',
  currency: 'INR',
  amountRupees: 0,
  method: 'bank_transfer',
  reference: '',
  status: 'paid',
  notes: '',
})

const payoutMethodOptions = [
  { label: 'Bank Transfer', value: 'bank_transfer' },
  { label: 'UPI', value: 'upi' },
  { label: 'PayPal', value: 'paypal' },
  { label: 'Other', value: 'other' },
]

const payoutStatusOptions = [
  { label: 'Pending', value: 'pending' },
  { label: 'Processing', value: 'processing' },
  { label: 'Paid', value: 'paid' },
]

const statusOptions = [
  { label: 'Accrued', value: 'accrued' },
  { label: 'Included in Payout', value: 'included_in_payout' },
  { label: 'Paid', value: 'paid' },
]

const ledgerCols = [
  { label: 'Month', prop: 'periodMonth', width: 92, align: 'center' as const },
  { label: 'Author', slot: 'author', minWidth: 105, align: 'center' as const },
  { label: 'Book', slot: 'book', minWidth: 135, align: 'center' as const },
  { label: 'Units', prop: 'unitsSold', width: 66, align: 'center' as const },
  { label: 'Gross', slot: 'gross', width: 96, align: 'center' as const },
  { label: 'Royalty', slot: 'royalty', width: 132, align: 'center' as const },
  { label: 'Status', slot: 'status', width: 150, align: 'center' as const },
  { label: 'Action', slot: 'actions', width: 130, align: 'center' as const },
]

const payoutCols = [
  { label: 'Payout #', prop: 'payoutNumber', width: 138, align: 'center' as const },
  { label: 'Author', slot: 'author', minWidth: 125, align: 'center' as const },
  { label: 'Period', prop: 'periodLabel', width: 115, align: 'center' as const },
  { label: 'Amount', slot: 'amount', width: 105, align: 'center' as const },
  { label: 'Reference', prop: 'reference', minWidth: 120, align: 'center' as const },
  { label: 'Status', slot: 'status', width: 120, align: 'center' as const },
  { label: 'Date', slot: 'date', width: 105, align: 'center' as const },
  { label: 'Action', slot: 'actions', width: 100, align: 'center' as const },
]

function handleLedgerSearch() {
  window.clearTimeout(ledgerTimer)
  ledgerTimer = window.setTimeout(() => { listQuery.page = 1; fetchLedger() }, 300)
}

function handlePayoutSearch() {
  window.clearTimeout(payoutTimer)
  payoutTimer = window.setTimeout(() => { fetchPayouts() }, 300)
}

async function fetchLedger() {
  loading.value = true
  try {
    const p = new URLSearchParams({ page: String(listQuery.page), limit: String(listQuery.limit) })
    if (listQuery.search.trim()) p.set('search', listQuery.search.trim())
    if (listQuery.status) p.set('status', listQuery.status)
    if (listQuery.periodMonth) p.set('periodMonth', listQuery.periodMonth)
    const res = await adminApi<{ data: any[]; totalCount: number }>(`/revenue?${p.toString()}`)
    entries.value = res.data || []
    total.value = res.totalCount || 0
  } finally { loading.value = false }
}

async function fetchPayouts() {
  const p = new URLSearchParams()
  if (payoutQuery.search.trim()) p.set('search', payoutQuery.search.trim())
  if (payoutQuery.status) p.set('status', payoutQuery.status)
  const qs = p.toString()
  const res = await adminApi<{ data: any[] }>(`/payouts${qs ? `?${qs}` : ''}`).catch(() => ({ data: [] }))
  payouts.value = res.data || []
}

async function removeEntry(row: any) {
  try {
    await ElMessageBox.confirm('Delete this revenue entry?', 'Confirm', { type: 'warning' })
    await adminApi(`/revenue/${row._id}`, { method: 'DELETE' })
    ElMessage.success('Deleted')
    fetchLedger()
  } catch { /* cancelled */ }
}

async function removePayout(row: any) {
  if (row.status === 'paid') return
  try {
    await ElMessageBox.confirm(`Delete payout ${row.payoutNumber}? Linked revenue entries will return to accrued status.`, 'Confirm Delete', { type: 'warning' })
    await adminApi(`/payouts/${row._id}`, { method: 'DELETE' })
    ElMessage.success('Payout deleted')
    fetchPayouts()
    fetchLedger()
  } catch (err: any) {
    if (err !== 'cancel' && err?.message) ElMessage.error(err.message)
  }
}

async function loadAuthorOptions() {
  if (authorOptions.value.length) return
  const res = await adminApi<{ data: any[] }>('/payouts/author-options').catch(() => ({ data: [] }))
  authorOptions.value = (res.data || []).map((a) => ({ label: a.name, value: a._id }))
}

async function openPayoutModal(row?: any) {
  await loadAuthorOptions()
  if (row) {
    editingPayoutId.value = String(row._id)
    Object.assign(payoutForm, {
      authorId: String(row.authorId?._id || row.authorId || ''),
      periodLabel: row.periodLabel || '',
      currency: row.currency || 'INR',
      amountRupees: Number((Number(row.amountMinor || 0) / 100).toFixed(2)),
      method: row.method || 'bank_transfer',
      reference: row.reference || '',
      status: row.status || 'pending',
      notes: row.notes || '',
    })
  } else {
    editingPayoutId.value = ''
    Object.assign(payoutForm, {
      authorId: authorOptions.value[0]?.value || '',
      periodLabel: new Date().toLocaleString('en-IN', { month: 'short', year: 'numeric' }),
      currency: 'INR',
      amountRupees: 0,
      method: 'bank_transfer',
      reference: '',
      status: 'pending',
      notes: '',
    })
  }
  payoutModal.value = true
}

async function savePayout() {
  if (!payoutForm.authorId || !payoutForm.periodLabel.trim() || Number(payoutForm.amountRupees) <= 0) {
    ElMessage.warning('Select an author, enter a period label, and specify a positive amount.')
    return
  }
  savingPayout.value = true
  try {
    const body = JSON.stringify({
      authorId: payoutForm.authorId,
      periodLabel: payoutForm.periodLabel.trim(),
      currency: payoutForm.currency,
      amountMinor: Math.round(Number(payoutForm.amountRupees) * 100),
      method: payoutForm.method,
      reference: payoutForm.reference.trim(),
      status: payoutForm.status,
      notes: payoutForm.notes.trim(),
    })
    if (editingPayoutId.value) {
      await adminApi(`/payouts/${editingPayoutId.value}`, { method: 'PATCH', body })
      ElMessage.success('Payout updated')
    } else {
      await adminApi('/payouts', { method: 'POST', body })
      ElMessage.success('Payout recorded')
    }
    payoutModal.value = false
    fetchPayouts()
    fetchLedger()
  } catch (err: any) {
    ElMessage.error(err?.message || 'Unable to save payout')
  } finally {
    savingPayout.value = false
  }
}

onMounted(() => { fetchLedger(); if (auth.can('payouts', 'view')) fetchPayouts() })
</script>

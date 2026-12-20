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
            <AppButton v-if="auth.can('payouts', 'create')" variant="primary" @click="openPayoutModal">
              <Plus :size="15" style="margin-right: 5px" /> Record Payout
            </AppButton>
          </div>
        </div>
        <DataTable :data="payouts" :columns="payoutCols" :show-pagination="false">
          <template #author="{ row }"><span class="bw-cell-ellipsis" :title="row.authorId?.name || 'NA'">{{ row.authorId?.name || 'NA' }}</span></template>
          <template #amount="{ row }"><strong>{{ formatMoney(row.amountMinor, row.currency) }}</strong></template>
          <template #status="{ row }"><StatusTag :status="row.status === 'paid' ? 'positive' : 'info'" :label="row.status" /></template>
          <template #date="{ row }">{{ formatShortDate(row.paidAt || row.createdAt) }}</template>
        </DataTable>
      </el-tab-pane>
    </TabsPanel>

    <FormModal v-model="payoutModal" title="Record Author Payout" width="480px">
      <el-form label-position="top">
        <el-form-item label="Author"><AppSelect v-model="payoutForm.authorId" :options="authorOptions" filterable /></el-form-item>
        <el-row :gutter="12">
          <el-col :span="12"><el-form-item label="Period Label"><AppInput v-model="payoutForm.periodLabel" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="Amount (INR)"><el-input-number v-model="payoutForm.amountRupees" :min="1" :precision="2" class="w-100" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="Method"><AppSelect v-model="payoutForm.method" :options="[{ label: 'Bank Transfer', value: 'bank_transfer' }, { label: 'UPI', value: 'upi' }, { label: 'PayPal', value: 'paypal' }]" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="Status"><AppSelect v-model="payoutForm.status" :options="[{ label: 'Pending', value: 'pending' }, { label: 'Processing', value: 'processing' }, { label: 'Paid', value: 'paid' }]" /></el-form-item></el-col>
        </el-row>
        <el-form-item label="UTR / Reference"><AppInput v-model="payoutForm.reference" /></el-form-item>
      </el-form>
      <template #footer>
        <AppButton variant="neutral" size="small" @click="payoutModal = false">Cancel</AppButton>
        <AppButton variant="primary" size="small" @click="savePayout">Save Payout</AppButton>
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

let ledgerTimer: number | undefined
let payoutTimer: number | undefined

const listQuery = reactive({ page: 1, limit: 10, search: '', status: '', periodMonth: '' })
const payoutQuery = reactive({ search: '', status: '' })
const payoutForm = reactive({ authorId: '', periodLabel: '', currency: 'INR', amountRupees: 0, method: 'bank_transfer', reference: '', status: 'paid' })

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

async function openPayoutModal() {
  if (!authorOptions.value.length) {
    const res = await adminApi<{ data: any[] }>('/authors?limit=100').catch(() => ({ data: [] }))
    authorOptions.value = (res.data || []).map((a) => ({ label: a.name, value: a._id }))
  }
  payoutForm.authorId = authorOptions.value[0]?.value || ''
  payoutForm.periodLabel = new Date().toLocaleString('en-IN', { month: 'short', year: 'numeric' })
  payoutModal.value = true
}

async function savePayout() {
  await adminApi('/payouts', {
    method: 'POST',
    body: JSON.stringify({
      authorId: payoutForm.authorId,
      periodLabel: payoutForm.periodLabel,
      currency: payoutForm.currency,
      amountMinor: Math.round(Number(payoutForm.amountRupees) * 100),
      method: payoutForm.method,
      reference: payoutForm.reference,
      status: payoutForm.status,
    }),
  })
  ElMessage.success('Payout recorded')
  payoutModal.value = false
  fetchPayouts()
}

onMounted(() => { fetchLedger(); if (auth.can('payouts', 'view')) fetchPayouts() })
</script>

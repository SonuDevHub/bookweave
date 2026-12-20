<template>
  <PageShell>
    <div class="filter-bar-oneline">
      <AppInput v-model="listQuery.search" class="filter-search" placeholder="Search order #, buyer name, or email..." clearable @input="handleSearch">
        <template #prefix><Search :size="15" /></template>
      </AppInput>
      <AppSelect v-model="listQuery.status" class="filter-select" placeholder="Payment Status" :options="statusOptions" clearable @change="handleFilter" />
    </div>

    <DataTable
      :data="list"
      :columns="columns"
      :loading="loading"
      :current-page="listQuery.page"
      :page-size="listQuery.limit"
      :total="total"
      @current-change="(p: number) => { listQuery.page = p; fetchList() }"
      @size-change="(s: number) => { listQuery.limit = s; listQuery.page = 1; fetchList() }"
    >
      <template #orderNumber="{ row }">
        <span class="code-badge" :title="row.orderNumber">{{ row.orderNumber }}</span>
      </template>
      <template #buyer="{ row }">
        <span class="bw-cell-ellipsis" :title="row.billingDetails?.name || 'NA'" style="font-weight: 600; color: var(--bw-ink)">{{ row.billingDetails?.name || 'NA' }}</span>
      </template>
      <template #email="{ row }">
        <span class="bw-cell-ellipsis bw-muted" :title="row.billingDetails?.email || 'NA'">{{ row.billingDetails?.email || 'NA' }}</span>
      </template>
      <template #total="{ row }">
        <span class="bw-tabular" style="font-weight: 600; color: var(--bw-ink)">{{ formatMoney(row.totalMinor, row.currency) }}</span>
      </template>
      <template #status="{ row }">
        <StatusTag :status="mapStatus(row.paymentStatus)" :label="(row.paymentStatus || 'pending').replace(/_/g, ' ')" />
      </template>
      <template #createdAt="{ row }">
        <span class="bw-tabular bw-muted" style="font-size: 12.5px">{{ formatDate(row.createdAt) }}</span>
      </template>
      <template #actions="{ row }">
        <div class="actions-group">
          <RouterLink :to="`/orders/view/${row._id}`" title="View Order">
            <AppButton size="small" variant="outline" class="table-icon-btn"><Eye :size="14" /></AppButton>
          </RouterLink>
          <AppButton
            v-if="auth.can('orders', 'approve') && row.paymentStatus !== 'paid' && row.paymentStatus !== 'cancelled'"
            size="small"
            variant="primary"
            class="table-icon-btn"
            title="Mark Paid"
            @click="openMarkPaid(row)"
          >
            <CheckCircle2 :size="14" />
          </AppButton>
          <AppButton
            v-if="auth.can('orders', 'export') && row.invoiceId"
            size="small"
            variant="neutral"
            class="table-icon-btn"
            title="Download Invoice PDF"
            @click="downloadInvoice(row.invoiceId, row.invoiceNumber)"
          >
            <Download :size="14" />
          </AppButton>
        </div>
      </template>
    </DataTable>

    <FormModal v-model="paidModal" title="Mark Order as Paid" width="440px">
      <p style="font-size: 13.5px; color: var(--bw-muted); margin: 0 0 14px; line-height: 1.55">
        Confirming payment for <strong style="color: var(--bw-ink)">{{ selectedOrder?.orderNumber }}</strong> will unlock the eBook(s) in the buyer's library and generate a numbered tax invoice.
      </p>
      <el-form label-position="top">
        <el-form-item label="Payment Reference">
          <AppInput v-model="paymentReference" placeholder="e.g. UPI-REF / BANK-UTR / MANUAL-CONFIRMED" />
        </el-form-item>
      </el-form>
      <template #footer>
        <AppButton variant="neutral" size="small" @click="paidModal = false">Cancel</AppButton>
        <AppButton variant="primary" size="small" :loading="savingPaid" @click="confirmMarkPaid">Confirm Paid</AppButton>
      </template>
    </FormModal>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { CheckCircle2, Download, Eye, Search } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { adminApi, formatDate, formatMoney } from '@/api/client'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import DataTable from '@/components/DataTable/index.vue'
import AppInput from '@/components/Input/index.vue'
import AppSelect from '@/components/Select/index.vue'
import AppButton from '@/components/Button/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'
import FormModal from '@/components/FormModal/index.vue'

defineOptions({ name: 'OrdersIndex' })

const auth = useAdminAuthStore()
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
let timer: number | undefined

const paidModal = ref(false)
const savingPaid = ref(false)
const selectedOrder = ref<any | null>(null)
const paymentReference = ref('MANUAL-CONFIRMED')

const listQuery = reactive({ page: 1, limit: 10, search: '', status: '' })

const statusOptions = [
  { label: 'Reserved (Pending)', value: 'reserved_payment_disabled' },
  { label: 'Pending', value: 'pending' },
  { label: 'Paid', value: 'paid' },
  { label: 'Failed', value: 'failed' },
  { label: 'Cancelled', value: 'cancelled' },
]

const columns = [
  { label: 'Order #', slot: 'orderNumber', width: 150, align: 'center' as const },
  { label: 'Buyer', slot: 'buyer', minWidth: 120, align: 'center' as const },
  { label: 'Email', slot: 'email', minWidth: 155, align: 'center' as const },
  { label: 'Total', slot: 'total', width: 105, align: 'center' as const },
  { label: 'Payment', slot: 'status', width: 165, align: 'center' as const },
  { label: 'Date', slot: 'createdAt', width: 112, align: 'center' as const },
  { label: 'Action', slot: 'actions', width: 124, align: 'center' as const },
]

function mapStatus(s: string) {
  if (s === 'paid') return 'positive'
  if (s === 'failed' || s === 'cancelled') return 'negative'
  if (s === 'reserved_payment_disabled') return 'info'
  return 'pending'
}

function handleSearch() {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => { listQuery.page = 1; fetchList() }, 300)
}

function handleFilter() {
  listQuery.page = 1
  fetchList()
}

async function fetchList() {
  loading.value = true
  try {
    const qs = new URLSearchParams({ page: String(listQuery.page), limit: String(listQuery.limit) })
    if (listQuery.search) qs.set('search', listQuery.search)
    if (listQuery.status) qs.set('status', listQuery.status)
    const res = await adminApi<{ data: any[]; totalCount: number }>(`/orders?${qs.toString()}`)
    list.value = res.data || []
    total.value = res.totalCount ?? list.value.length
  } catch (err: any) {
    ElMessage.error(err?.message || 'Failed to load orders')
  } finally {
    loading.value = false
  }
}

function openMarkPaid(row: any) {
  selectedOrder.value = row
  paymentReference.value = 'MANUAL-CONFIRMED'
  paidModal.value = true
}

async function confirmMarkPaid() {
  if (!selectedOrder.value) return
  savingPaid.value = true
  try {
    const res = await adminApi<{ message?: string }>(`/orders/${selectedOrder.value._id}/mark-paid`, {
      method: 'PATCH',
      body: JSON.stringify({ paymentReference: paymentReference.value.trim() || 'MANUAL-CONFIRMED' }),
    })
    ElMessage.success(res.message || 'Order marked as paid')
    paidModal.value = false
    await fetchList()
  } catch (err: any) {
    ElMessage.error(err?.message || 'Failed to mark order paid')
  } finally {
    savingPaid.value = false
  }
}

async function downloadInvoice(invoiceId: string, invoiceNumber?: string) {
  try {
    const res = await fetch(`/admin/api/invoices/${invoiceId}/pdf`, { credentials: 'include' })
    if (!res.ok) throw new Error('Unable to download invoice PDF')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${invoiceNumber || 'invoice'}.pdf`
    a.click()
    URL.revokeObjectURL(url)
  } catch (err: any) {
    ElMessage.error(err?.message || 'Invoice download failed')
  }
}

onMounted(fetchList)
</script>

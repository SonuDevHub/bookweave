<template>
  <PageShell :show-back="true">
    <section v-loading="loading">
      <el-form label-position="top">
        <div class="pagebordersection">
          <div class="pagebordersectionheading">
            <span>Order Information</span>
            <StatusTag :status="mapStatus(order.paymentStatus)" :label="(order.paymentStatus || 'pending').replace(/_/g, ' ')" />
          </div>

          <el-row :gutter="20">
            <el-col :md="12" :sm="12" :xs="24">
              <el-form-item label="Order Number"><span class="code-badge">{{ order.orderNumber || 'NA' }}</span></el-form-item>
            </el-col>
            <el-col :md="12" :sm="12" :xs="24">
              <div class="frightupdatebtn">
                <AppButton
                  v-if="auth.can('orders', 'export') && order.invoice?._id"
                  variant="outline"
                  @click="downloadInvoice"
                >
                  <Download :size="15" style="margin-right: 6px" /> Download Invoice
                </AppButton>
                <AppButton
                  v-if="auth.can('orders', 'approve') && order.paymentStatus && order.paymentStatus !== 'paid' && order.paymentStatus !== 'cancelled'"
                  variant="primary"
                  @click="paidModal = true"
                >
                  <CheckCircle2 :size="15" style="margin-right: 6px" /> Mark Paid
                </AppButton>
              </div>
            </el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Buyer Name"><span class="view-value">{{ order.billingDetails?.name || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Email"><span class="view-value">{{ order.billingDetails?.email || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Phone"><span class="view-value">{{ order.billingDetails?.phone || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Country"><span class="view-value">{{ order.billingDetails?.country || 'NA' }}</span></el-form-item></el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Subtotal"><span class="view-value bw-tabular">{{ formatMoney(order.subtotalMinor, order.currency) }}</span></el-form-item></el-col>
            <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Tax"><span class="view-value bw-tabular">{{ formatMoney(order.taxMinor, order.currency) }}</span></el-form-item></el-col>
            <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Total"><span class="view-large-content bw-tabular" style="color: var(--bw-primary)">{{ formatMoney(order.totalMinor, order.currency) }}</span></el-form-item></el-col>
            <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Payment Reference"><span class="view-value">{{ order.paymentReference || 'NA' }}</span></el-form-item></el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Provider"><span class="view-value">{{ order.paymentProvider || 'manual' }}</span></el-form-item></el-col>
            <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Invoice #"><span class="code-badge">{{ order.invoice?.invoiceNumber || 'Not generated' }}</span></el-form-item></el-col>
            <el-col :md="12" :sm="24" :xs="24"><el-form-item label="Billing Address"><span class="view-value">{{ order.billingDetails?.address || 'NA' }}</span></el-form-item></el-col>
          </el-row>
        </div>

        <div class="pagebordersection">
          <div class="pagebordersectionheading"><span>Purchased Items ({{ (order.items || []).length }})</span></div>
          <DataTable :data="order.items || []" :columns="itemCols" :show-pagination="false">
            <template #title="{ row }">
              <div style="font-weight: 600; color: var(--bw-ink)">{{ row.titleSnapshot || row.title || 'Book' }}</div>
            </template>
            <template #unitPrice="{ row }">
              <span class="bw-tabular">{{ formatMoney(row.unitPriceMinor, order.currency) }}</span>
            </template>
            <template #lineTotal="{ row }">
              <strong class="bw-tabular">{{ formatMoney(row.lineTotalMinor ?? row.unitPriceMinor * (row.quantity || 1), order.currency) }}</strong>
            </template>
          </DataTable>
        </div>

        <div class="pagebordersection">
          <div class="pagebordersectionheading"><span>Record Information</span></div>
          <el-row :gutter="20">
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Created At"><span class="view-value">{{ formatDateTime(order.createdAt) }}</span></el-form-item></el-col>
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Paid At"><span class="view-value">{{ order.paidAt ? formatDateTime(order.paidAt) : 'Not paid' }}</span></el-form-item></el-col>
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Updated At"><span class="view-value">{{ formatDateTime(order.updatedAt) }}</span></el-form-item></el-col>
          </el-row>
        </div>

        <div class="actions-centered">
          <RouterLink to="/orders"><AppButton variant="neutral"><ArrowLeft :size="15" style="margin-right: 6px" /> Back</AppButton></RouterLink>
        </div>
      </el-form>
    </section>

    <FormModal v-model="paidModal" title="Mark Order as Paid" width="440px">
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
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, CheckCircle2, Download } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { adminApi, formatMoney } from '@/api/client'
import { formatDateTime } from '@/utils/format'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import DataTable from '@/components/DataTable/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'
import AppButton from '@/components/Button/index.vue'
import AppInput from '@/components/Input/index.vue'
import FormModal from '@/components/FormModal/index.vue'

defineOptions({ name: 'OrdersView' })

const route = useRoute()
const auth = useAdminAuthStore()
const loading = ref(true)
const order = ref<any>({})
const paidModal = ref(false)
const savingPaid = ref(false)
const paymentReference = ref('MANUAL-CONFIRMED')

const itemCols = [
  { label: 'Title', slot: 'title', minWidth: 220 },
  { label: 'Qty', prop: 'quantity', width: 80, align: 'center' as const },
  { label: 'Unit Price', slot: 'unitPrice', width: 130, align: 'center' as const },
  { label: 'Line Total', slot: 'lineTotal', width: 140, align: 'center' as const },
]

function mapStatus(s: string) {
  if (s === 'paid') return 'positive'
  if (s === 'failed' || s === 'cancelled') return 'negative'
  if (s === 'reserved_payment_disabled') return 'info'
  return 'pending'
}

async function fetchDetail() {
  loading.value = true
  try {
    const res = await adminApi<{ data: any }>(`/orders/${route.params.id}`)
    order.value = res.data || {}
  } catch (err: any) {
    ElMessage.error(err?.message || 'Failed to load order')
  } finally {
    loading.value = false
  }
}

async function confirmMarkPaid() {
  savingPaid.value = true
  try {
    const res = await adminApi<{ message?: string }>(`/orders/${route.params.id}/mark-paid`, {
      method: 'PATCH',
      body: JSON.stringify({ paymentReference: paymentReference.value.trim() || 'MANUAL-CONFIRMED' }),
    })
    ElMessage.success(res.message || 'Order marked as paid')
    paidModal.value = false
    await fetchDetail()
  } catch (err: any) {
    ElMessage.error(err?.message || 'Failed to mark order paid')
  } finally {
    savingPaid.value = false
  }
}

async function downloadInvoice() {
  if (!order.value.invoice?._id) return
  try {
    const res = await fetch(`/admin/api/invoices/${order.value.invoice._id}/pdf`, { credentials: 'include' })
    if (!res.ok) throw new Error('Unable to download invoice PDF')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${order.value.invoice.invoiceNumber || 'invoice'}.pdf`
    a.click()
    URL.revokeObjectURL(url)
  } catch (err: any) {
    ElMessage.error(err?.message || 'Invoice download failed')
  }
}

onMounted(fetchDetail)
</script>

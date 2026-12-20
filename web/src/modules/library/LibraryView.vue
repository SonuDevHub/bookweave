<template>
  <div>
    <section class="bw-page-head">
      <div class="bw-container">
        <p class="bw-eyebrow">Reader Space</p>
        <h1>My Library &amp; Orders</h1>
        <p class="bw-lead">Continue reading your digital editions, manage shelves, and download invoices.</p>
      </div>
    </section>

    <section class="bw-section bw-section--compact">
      <div class="bw-container">
        <BwTabs v-model="tab" :tabs="tabs" style="margin-bottom: 24px" />

        <div v-if="loading" class="bw-lib-grid">
          <div v-for="n in 2" :key="n" class="bw-lib-skel" />
        </div>

        <template v-else-if="tab === 'owned'">
          <div v-if="ownedBooks.length" class="bw-lib-grid">
            <div v-for="item in ownedBooks" :key="item.id" class="bw-lib-card">
              <img :src="item.book.coverImage?.url" :alt="item.book.title" />
              <div class="bw-lib-card__info">
                <h3>{{ item.book.title }}</h3>
                <p class="bw-muted">{{ item.book.author }}</p>
                <div class="bw-progress">
                  <div class="bw-progress__track">
                    <div class="bw-progress__fill" :style="{ width: `${item.percentComplete}%` }" />
                  </div>
                  <span class="bw-tabular bw-muted">{{ item.percentComplete }}%</span>
                </div>
                <BwButton :to="`/read/${item.book.slug}`" variant="primary" size="sm">
                  <BookOpen :size="14" />
                  {{ item.percentComplete > 0 ? 'Continue Reading' : 'Read Online' }}
                </BwButton>
              </div>
            </div>
          </div>
          <div v-else class="bw-empty-box">
            <BookOpen :size="30" />
            <h3 class="bw-serif">No digital editions unlocked yet</h3>
            <BwButton to="/books" variant="primary">Browse eBooks</BwButton>
          </div>
        </template>

        <template v-else-if="tab === 'shelves'">
          <div v-if="shelfBooks.length" class="bw-lib-grid">
            <div v-for="item in shelfBooks" :key="item.id" class="bw-lib-card">
              <img :src="item.book.coverImage?.url" :alt="item.book.title" />
              <div class="bw-lib-card__info">
                <BwBadge tone="teal" size="sm">{{ item.shelf.replace(/_/g, ' ') }}</BwBadge>
                <h3 style="margin-top: 8px">{{ item.book.title }}</h3>
                <p class="bw-muted" style="margin-bottom: 12px">{{ item.book.author }}</p>
                <BwButton :to="`/books/${item.book.slug}`" variant="neutral" size="sm">Open Book</BwButton>
              </div>
            </div>
          </div>
          <div v-else class="bw-empty-box">
            <p class="bw-muted" style="margin: 0">Add books to Want to Read, Currently Reading, or Finished from any book page.</p>
          </div>
        </template>

        <template v-else>
          <template v-if="orders.length">
            <div class="bw-orders-table-wrap">
              <table class="bw-orders-table">
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Book</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in orders" :key="row.id">
                    <td><span class="bw-order-code" :title="row.orderNumber">{{ row.orderNumber }}</span></td>
                    <td :title="`${row.items[0]?.titleSnapshot || ''}${row.items[0]?.authorSnapshot ? ' — ' + row.items[0].authorSnapshot : ''}`">
                      <span class="bw-td-ellipsis"><strong style="color: var(--bw-ink)">{{ row.items[0]?.titleSnapshot }}</strong></span>
                    </td>
                    <td class="bw-tabular" style="font-weight: 600">{{ appStore.formatMinor(row.totalMinor, row.currency) }}</td>
                    <td><BwBadge :tone="statusTone(row.paymentStatus)" :title="row.paymentStatus.replace(/_/g, ' ')" size="sm">{{ row.paymentStatus.replace(/_/g, ' ') }}</BwBadge></td>
                    <td>
                      <div class="bw-order-actions">
                        <BwButton
                          v-if="row.invoiceId"
                          :href="`/api/invoices/${row.invoiceId}/pdf`"
                          target="_blank"
                          rel="noopener"
                          variant="neutral"
                          size="sm"
                        >
                          <Download :size="13" /> {{ row.invoiceNumber || 'Invoice' }}
                        </BwButton>
                        <BwButton
                          v-if="canCancel(row.paymentStatus)"
                          variant="danger"
                          size="sm"
                          :loading="cancellingId === row.id"
                          @click="cancelOrder(row)"
                        >
                          Cancel
                        </BwButton>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Mobile stacked cards for orders -->
            <div class="bw-orders-mobile">
              <article v-for="row in orders" :key="`m-${row.id}`" class="bw-order-card">
                <div class="bw-order-card__top">
                  <span class="bw-order-code">{{ row.orderNumber }}</span>
                  <BwBadge :tone="statusTone(row.paymentStatus)" size="sm">{{ row.paymentStatus.replace(/_/g, ' ') }}</BwBadge>
                </div>
                <p class="bw-order-card__title">{{ row.items[0]?.titleSnapshot || 'Order' }}</p>
                <div class="bw-order-card__bottom">
                  <strong class="bw-tabular">{{ appStore.formatMinor(row.totalMinor, row.currency) }}</strong>
                  <div class="bw-order-actions">
                    <BwButton
                      v-if="row.invoiceId"
                      :href="`/api/invoices/${row.invoiceId}/pdf`"
                      target="_blank"
                      rel="noopener"
                      variant="neutral"
                      size="sm"
                    >
                      <Download :size="13" /> Invoice
                    </BwButton>
                    <BwButton
                      v-if="canCancel(row.paymentStatus)"
                      variant="danger"
                      size="sm"
                      :loading="cancellingId === row.id"
                      @click="cancelOrder(row)"
                    >
                      Cancel
                    </BwButton>
                  </div>
                </div>
              </article>
            </div>
          </template>
          <div v-else class="bw-empty-box">
            <p class="bw-muted" style="margin: 0">No orders yet.</p>
          </div>
        </template>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { BookOpen, Download } from 'lucide-vue-next'
import { ElMessage, ElMessageBox } from 'element-plus'
import { apiRequest } from '@/api/client'
import type { BookDTO, Currency } from '@/types'
import { useAppStore } from '@/stores/app'
import BwTabs from '@/components/ui/BwTabs.vue'
import BwButton from '@/components/ui/BwButton.vue'
import BwBadge from '@/components/ui/BwBadge.vue'

interface LibraryItem {
  id: string
  shelf: 'want_to_read' | 'currently_reading' | 'finished'
  isOwned: boolean
  lastPage: number
  totalPages: number
  percentComplete: number
  book: BookDTO
}

interface OrderRow {
  id: string
  orderNumber: string
  items: Array<{ titleSnapshot: string; authorSnapshot: string; slugSnapshot: string }>
  currency: Currency
  totalMinor: number
  paymentStatus: string
  createdAt: string
  invoiceId: string | null
  invoiceNumber: string | null
}

const appStore = useAppStore()
const tab = ref('owned')
const loading = ref(true)
const cancellingId = ref('')
const items = ref<LibraryItem[]>([])
const orders = ref<OrderRow[]>([])

const ownedBooks = computed(() => items.value.filter((i) => i.isOwned))
const shelfBooks = computed(() => [
  ...items.value.filter((i) => i.shelf === 'currently_reading'),
  ...items.value.filter((i) => i.shelf === 'want_to_read'),
  ...items.value.filter((i) => i.shelf === 'finished'),
])

const tabs = computed(() => [
  { label: 'Owned eBooks', value: 'owned', count: ownedBooks.value.length },
  { label: 'Reading List', value: 'shelves', count: shelfBooks.value.length },
  { label: 'Orders & Invoices', value: 'orders', count: orders.value.length },
])

function canCancel(status: string) {
  return status === 'reserved' || status === 'pending_payment' || status === 'reserved_payment_disabled' || status === 'pending'
}

function statusTone(status: string): 'success' | 'warning' | 'danger' | 'neutral' {
  if (status === 'paid') return 'success'
  if (canCancel(status)) return 'warning'
  if (status === 'refunded' || status === 'cancelled' || status === 'failed') return 'danger'
  return 'neutral'
}

async function load() {
  loading.value = true
  try {
    const [libRes, ordRes] = await Promise.all([
      apiRequest<{ data: LibraryItem[] }>('/library'),
      apiRequest<{ data: OrderRow[] }>('/orders'),
    ])
    items.value = libRes.data || []
    orders.value = ordRes.data || []
  } catch (err: any) {
    ElMessage.error(err?.message || 'Unable to load library')
  } finally {
    loading.value = false
  }
}

async function cancelOrder(row: OrderRow) {
  try {
    await ElMessageBox.confirm(`Cancel order ${row.orderNumber}?`, 'Cancel Order', {
      type: 'warning',
      confirmButtonText: 'Cancel Order',
      cancelButtonText: 'Keep',
    })
    cancellingId.value = row.id
    await apiRequest(`/orders/${row.id}/cancel`, { method: 'POST' })
    ElMessage.success('Order cancelled')
    await load()
  } catch (err: any) {
    if (err !== 'cancel' && err?.message) ElMessage.error(err.message)
  } finally {
    cancellingId.value = ''
  }
}

onMounted(load)
</script>

<style scoped lang="scss">
.bw-lib-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.bw-lib-skel {
  height: 156px;
  border-radius: var(--bw-radius-lg);
  background: var(--bw-surface-muted);
}

.bw-lib-card {
  display: flex;
  gap: 18px;
  padding: 18px;
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius-lg);
  background: #fff;
  box-shadow: var(--bw-shadow-xs);

  img {
    width: 84px;
    height: 124px;
    object-fit: cover;
    border-radius: 5px;
    flex-shrink: 0;
    border: 1px solid var(--bw-border);
  }
}

.bw-lib-card__info {
  flex: 1;
  min-width: 0;

  h3 { font-size: 20px; }
  p { margin: 4px 0 0; font-size: 13.5px; }
}

.bw-progress {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 12px 0 14px;
  font-size: 12.5px;
}

.bw-progress__track {
  flex: 1;
  height: 7px;
  border-radius: 99px;
  background: var(--bw-border);
  overflow: hidden;
}

.bw-progress__fill {
  height: 100%;
  border-radius: 99px;
  background: var(--bw-primary);
  transition: width 550ms var(--bw-ease);
}

.bw-orders-mobile {
  display: none;
}

.bw-order-card {
  padding: 16px;
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius);
  background: #fff;
  box-shadow: var(--bw-shadow-xs);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bw-order-card__top,
.bw-order-card__bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.bw-order-card__title {
  margin: 0;
  font-family: var(--bw-font-serif);
  font-size: 16.5px;
  color: var(--bw-ink);
}

.bw-orders-table-wrap {
  width: 100%;
  overflow-x: auto;
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius-lg);
  background: #fff;
}

.bw-orders-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  min-width: 720px;

  th {
    padding: 13px 12px;
    text-align: center;
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--bw-muted);
    background: var(--bw-cream-subtle);
    border-bottom: 1px solid var(--bw-border);
    white-space: nowrap;
  }

  td {
    padding: 13px 12px;
    text-align: center;
    border-bottom: 1px solid var(--bw-border);
    font-size: 14px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  tr:last-child td { border-bottom: 0; }
}

.bw-td-ellipsis {
  display: inline-block;
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: middle;
}

.bw-order-code {
  display: inline-block;
  max-width: 100%;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12.5px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 6px;
  background: var(--bw-surface-muted);
  color: var(--bw-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: middle;
}

.bw-order-actions {
  display: inline-flex;
  gap: 8px;
  justify-content: center;
}

.bw-empty-box {
  padding: 56px 24px;
  text-align: center;
  border: 1px dashed var(--bw-border-strong);
  border-radius: var(--bw-radius-lg);
  background: var(--bw-cream-subtle);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: var(--bw-primary);

  h3 { font-size: 24px; }
}

@media (max-width: 720px) {
  .bw-lib-grid { grid-template-columns: 1fr; }
  .bw-orders-table-wrap { display: none; }
  .bw-orders-mobile {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
}
</style>

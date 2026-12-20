<template>
  <div class="bw-checkout-page">
    <div class="bw-container bw-container--narrow bw-checkout-page__inner">
      <div v-if="loading" class="bw-checkout-skel" />

      <div v-else-if="completed && book" class="bw-result-card">
        <span class="bw-result-card__icon" :class="completed.paymentStatus === 'paid' ? 'is-paid' : 'is-reserved'">
          <CheckCircle2 :size="32" />
        </span>
        <h1 class="bw-serif">
          {{ completed.paymentStatus === 'paid' ? 'Book unlocked in your library!' : 'Order reserved successfully' }}
        </h1>
        <p class="bw-muted">
          {{
            completed.paymentStatus === 'paid'
              ? `Order ${completed.orderNumber} is complete. Your invoice is ready to download.`
              : `Order ${completed.orderNumber} is reserved. Online payments are launching soon — our team will reach out with confirmation steps.`
          }}
        </p>
        <div class="bw-result-card__actions">
          <BwButton v-if="completed.paymentStatus === 'paid'" :to="`/read/${book.slug}`" variant="primary" size="lg">
            <BookOpen :size="16" /> Read Now
          </BwButton>
          <BwButton
            v-if="completed.invoiceId"
            :href="`/api/invoices/${completed.invoiceId}/pdf`"
            target="_blank"
            rel="noopener"
            variant="neutral"
            size="lg"
          >
            <Download :size="16" /> Download Invoice ({{ completed.invoiceNumber }})
          </BwButton>
          <BwButton to="/library" variant="outline" size="lg">Go to My Library</BwButton>
        </div>
      </div>

      <template v-else-if="book">
        <p class="bw-eyebrow">Checkout</p>
        <h1 class="bw-checkout-title">
          {{ book.isFree ? 'Add Free Digital Edition' : 'Digital Edition Checkout' }}
        </h1>

        <div v-if="!book.isFree && isLaunchDisabledMode" class="bw-info-banner">
          <Info :size="18" />
          <div>
            <strong>Online payment gateway is launching soon</strong>
            <p>No card is charged today. Placing this order reserves the digital edition, generates your official invoice PDF, and notifies our team to send manual payment instructions.</p>
          </div>
        </div>

        <div class="bw-checkout-grid">
          <div class="bw-surface-card bw-checkout-panel">
            <h2 class="bw-serif">Billing Details</h2>
            <form class="bw-form" @submit.prevent="placeOrder">
              <div class="bw-two-col">
                <BwInput v-model="form.name" label="Full Name" required />
                <BwInput v-model="form.email" type="email" label="Email Address" required />
              </div>
              <div class="bw-two-col">
                <BwInput v-model="form.phone" label="Phone" />
                <BwInput v-model="form.country" label="Country" />
              </div>
              <BwInput v-model="form.addressLine1" label="Address (for invoice)" placeholder="Street, apartment" />
              <div class="bw-three-col">
                <BwInput v-model="form.city" label="City" />
                <BwInput v-model="form.state" label="State" />
                <BwInput v-model="form.postalCode" label="Postal Code" />
              </div>
              <BwInput v-model="form.gstin" label="GSTIN (optional, for business invoices)" />
            </form>
          </div>

          <aside class="bw-surface-card bw-checkout-panel bw-summary-card">
            <h2 class="bw-serif">Order Summary</h2>
            <div class="bw-summary-book">
              <img :src="book.coverImage?.url" :alt="book.title" />
              <div>
                <strong>{{ book.title }}</strong>
                <p class="bw-muted">{{ book.author }}</p>
                <BwBadge tone="teal" size="sm" style="margin-top: 8px">PDF Digital Edition</BwBadge>
              </div>
            </div>

            <div class="bw-summary-rows">
              <div>
                <span>Subtotal ({{ appStore.currency }})</span>
                <strong class="bw-tabular">{{ appStore.formatMinor(priceMinor, appStore.currency) }}</strong>
              </div>
              <div class="bw-summary-total">
                <span>Total</span>
                <strong class="bw-tabular">{{ appStore.formatMinor(priceMinor, appStore.currency) }}</strong>
              </div>
            </div>

            <BwButton variant="primary" size="lg" block :loading="submitting" style="margin-top: 20px" @click="placeOrder">
              {{ book.isFree ? 'Unlock Free Edition' : isLaunchDisabledMode ? 'Reserve & Generate Invoice' : 'Proceed to Payment' }}
            </BwButton>

            <p class="bw-summary-note">
              <ShieldCheck :size="14" />
              Instant PDF invoice generated on order confirmation.
            </p>
          </aside>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { BookOpen, CheckCircle2, Download, Info, ShieldCheck } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { apiRequest } from '@/api/client'
import type { BookDTO } from '@/types'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import BwButton from '@/components/ui/BwButton.vue'
import BwInput from '@/components/ui/BwInput.vue'
import BwBadge from '@/components/ui/BwBadge.vue'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const auth = useAuthStore()

const loading = ref(true)
const submitting = ref(false)
const book = ref<BookDTO | null>(null)
const completed = ref<{
  orderNumber: string
  paymentStatus: string
  invoiceId: string | null
  invoiceNumber: string | null
  mode: string
} | null>(null)

const form = reactive({
  name: auth.user?.name || '',
  email: auth.user?.email || '',
  phone: auth.user?.phone || '',
  addressLine1: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  gstin: '',
  notes: '',
})

const priceMinor = computed(() => {
  if (!book.value || book.value.isFree) return 0
  return book.value.prices[appStore.currency] ?? book.value.priceMinor
})

const isLaunchDisabledMode = computed(() => (appStore.config?.paymentMode || 'disabled') === 'disabled')

onMounted(async () => {
  try {
    const res = await apiRequest<{ data: { book: BookDTO } }>(
      `/books/${encodeURIComponent(String(route.params.slug))}`
    )
    book.value = res.data.book
  } catch (err: any) {
    ElMessage.error(err?.message || 'Book unavailable')
    router.replace('/books')
  } finally {
    loading.value = false
  }
})

async function placeOrder() {
  if (!book.value) return
  if (!form.name.trim() || !form.email.trim()) {
    ElMessage.warning('Please enter your name and email address.')
    return
  }

  submitting.value = true
  try {
    const res = await apiRequest<{
      message: string
      alreadyOwned?: boolean
      data: {
        order: { orderNumber: string; paymentStatus: string }
        invoiceId: string | null
        invoiceNumber: string | null
        paymentPayload?: { mode: string }
      }
    }>('/orders', {
      method: 'POST',
      body: JSON.stringify({
        bookId: book.value.id,
        currency: appStore.currency,
        idempotencyKey: `${auth.user?.id}-${book.value.id}-${appStore.currency}`,
        billingDetails: {
          name: form.name,
          email: form.email,
          phone: form.phone,
          addressLine1: form.addressLine1,
          city: form.city,
          state: form.state,
          postalCode: form.postalCode,
          country: form.country,
          gstin: form.gstin,
        },
        notes: form.notes,
      }),
    })

    ElMessage.success(res.message)
    if (res.alreadyOwned) {
      router.replace(`/read/${book.value.slug}`)
      return
    }
    completed.value = {
      orderNumber: res.data.order.orderNumber,
      paymentStatus: res.data.order.paymentStatus,
      invoiceId: res.data.invoiceId,
      invoiceNumber: res.data.invoiceNumber,
      mode: res.data.paymentPayload?.mode || 'disabled',
    }
  } catch (err: any) {
    ElMessage.error(err?.message || 'Could not process order.')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped lang="scss">
.bw-checkout-page {
  width: 100%;
  background: var(--bw-cream-subtle);
  min-height: calc(100vh - 70px);
}

.bw-checkout-page__inner {
  padding-block: 42px 80px;
}

.bw-checkout-title {
  font-size: clamp(28px, 3.6vw, 40px);
  margin-bottom: 24px;
}

.bw-checkout-skel {
  height: 360px;
  border-radius: var(--bw-radius-lg);
  background: var(--bw-border);
  opacity: 0.4;
}

.bw-info-banner {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px 20px;
  margin-bottom: 24px;
  border-radius: var(--bw-radius);
  background: var(--bw-secondary-soft);
  border: 1px solid rgba(64, 137, 155, 0.25);
  color: var(--bw-ink);

  svg { color: var(--bw-secondary); flex-shrink: 0; margin-top: 2px; }
  strong { display: block; font-size: 14px; }
  p { margin: 4px 0 0; font-size: 13.5px; color: var(--bw-muted); line-height: 1.55; }
}

.bw-checkout-grid {
  display: grid;
  grid-template-columns: 1.3fr 0.85fr;
  gap: 24px;
  align-items: start;
}

.bw-checkout-panel {
  padding: 26px;
  h2 { font-size: 22px; margin-bottom: 18px; }
}

.bw-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.bw-two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.bw-three-col {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.bw-summary-book {
  display: flex;
  gap: 14px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--bw-border);

  img {
    width: 68px;
    height: 100px;
    object-fit: cover;
    border-radius: 5px;
    border: 1px solid var(--bw-border);
    flex-shrink: 0;
  }

  strong { font-size: 15px; color: var(--bw-ink); }
  p { margin: 4px 0 0; font-size: 13px; }
}

.bw-summary-rows {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 14px;

  div {
    display: flex;
    justify-content: space-between;
  }
}

.bw-summary-total {
  padding-top: 12px;
  border-top: 1px solid var(--bw-border);
  font-size: 18px;
  color: var(--bw-ink);
}

.bw-summary-note {
  margin: 14px 0 0;
  font-size: 12px;
  color: var(--bw-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.bw-result-card {
  padding: 52px 32px;
  text-align: center;
  background: #fff;
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius-xl);
  box-shadow: var(--bw-shadow-sm);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;

  h1 { font-size: 32px; }
  p { margin: 0 0 12px; max-width: 520px; font-size: 15px; line-height: 1.65; }
}

.bw-result-card__icon {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  display: grid;
  place-items: center;

  &.is-paid { background: var(--bw-success-soft); color: var(--bw-success); }
  &.is-reserved { background: var(--bw-secondary-soft); color: var(--bw-secondary); }
}

.bw-result-card__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}

@media (max-width: 820px) {
  .bw-checkout-grid,
  .bw-two-col,
  .bw-three-col {
    grid-template-columns: 1fr;
  }
}
</style>

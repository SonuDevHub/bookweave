<template>
  <PageShell>
    <section v-loading="loading">
      <el-form label-position="top">
        <div class="pagebordersection">
          <div class="pagebordersectionheading"><span>Payments &amp; Publishing</span></div>
          <el-row :gutter="20">
            <el-col :md="12" :sm="12" :xs="24">
              <el-form-item label="Payment Gateway Mode">
                <AppSelect v-model="form.paymentMode" :options="paymentOptions" :disabled="!canEdit" />
              </el-form-item>
            </el-col>
            <el-col :md="12" :sm="12" :xs="24">
              <el-form-item label="Default Author Royalty (%)">
                <el-input-number v-model="form.defaultRoyaltyPercent" :min="0" :max="100" :disabled="!canEdit" style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :md="12" :sm="12" :xs="24">
              <el-form-item label="Accept New Author Submissions">
                <el-switch v-model="form.allowNewAuthorSubmissions" :disabled="!canEdit" />
              </el-form-item>
            </el-col>
            <el-col :md="12" :sm="12" :xs="24">
              <el-form-item label="Auto-Approve Reader Reviews">
                <el-switch v-model="form.autoApproveReviews" :disabled="!canEdit" />
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <div class="pagebordersection">
          <div class="pagebordersectionheading"><span>Invoice &amp; Tax / GST Details</span></div>
          <el-row :gutter="20">
            <el-col :md="12" :sm="12" :xs="24"><el-form-item label="Legal Seller Name"><AppInput v-model="form.sellerLegalName" :disabled="!canEdit" /></el-form-item></el-col>
            <el-col :md="12" :sm="12" :xs="24"><el-form-item label="Seller Email"><AppInput v-model="form.sellerEmail" :disabled="!canEdit" /></el-form-item></el-col>
            <el-col :md="8" :sm="12" :xs="24"><el-form-item label="GSTIN / Tax ID"><AppInput v-model="form.sellerGstin" :disabled="!canEdit" /></el-form-item></el-col>
            <el-col :md="5" :sm="12" :xs="24"><el-form-item label="Enable Tax"><el-switch v-model="form.taxEnabled" :disabled="!canEdit" /></el-form-item></el-col>
            <el-col :md="5" :sm="12" :xs="24"><el-form-item label="Tax Label"><AppInput v-model="form.taxLabel" :disabled="!canEdit" /></el-form-item></el-col>
            <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Tax Rate (%)"><el-input-number v-model="form.taxRatePercent" :min="0" :max="50" :disabled="!canEdit" style="width: 100%" /></el-form-item></el-col>
          </el-row>
          <el-form-item label="Seller Address">
            <AppInput v-model="form.sellerAddress" type="textarea" :rows="2" :disabled="!canEdit" />
          </el-form-item>
        </div>

        <div class="pagebordersection">
          <div class="pagebordersectionheading"><span>Multi-Currency Exchange Rates (from 1 INR)</span></div>
          <el-row :gutter="20">
            <el-col :md="8" :sm="8" :xs="24"><el-form-item label="INR → USD"><el-input-number v-model="form.usdRate" :step="0.001" :precision="4" :disabled="!canEdit" style="width: 100%" /></el-form-item></el-col>
            <el-col :md="8" :sm="8" :xs="24"><el-form-item label="INR → EUR"><el-input-number v-model="form.eurRate" :step="0.001" :precision="4" :disabled="!canEdit" style="width: 100%" /></el-form-item></el-col>
            <el-col :md="8" :sm="8" :xs="24"><el-form-item label="INR → GBP"><el-input-number v-model="form.gbpRate" :step="0.001" :precision="4" :disabled="!canEdit" style="width: 100%" /></el-form-item></el-col>
          </el-row>
        </div>

        <div class="pagebordersection">
          <div class="pagebordersectionheading"><span>Global SEO Defaults</span></div>
          <el-form-item label="Default Site Title"><AppInput v-model="form.siteTitle" :disabled="!canEdit" /></el-form-item>
          <el-form-item label="Default Meta Description"><AppInput v-model="form.siteDescription" type="textarea" :rows="2" :disabled="!canEdit" /></el-form-item>
        </div>

        <div v-if="canEdit" class="actions-centered">
          <AppButton variant="primary" size="large" :loading="saving" @click="save">Save Settings</AppButton>
        </div>
      </el-form>
    </section>
  </PageShell>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { adminApi } from '@/api/client'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import AppInput from '@/components/Input/index.vue'
import AppSelect from '@/components/Select/index.vue'
import AppButton from '@/components/Button/index.vue'

defineOptions({ name: 'SettingsView' })

const auth = useAdminAuthStore()
const canEdit = computed(() => auth.can('settings', 'edit'))
const loading = ref(true)
const saving = ref(false)

const paymentOptions = [
  { label: 'Disabled (Reservation Mode)', value: 'disabled' },
  { label: 'Razorpay (INR)', value: 'razorpay' },
  { label: 'Stripe (Global)', value: 'stripe' },
]

const form = reactive({
  paymentMode: 'disabled',
  defaultRoyaltyPercent: 70,
  taxEnabled: false,
  taxLabel: 'GST',
  taxRatePercent: 0,
  sellerLegalName: 'BookWeave Publication',
  sellerEmail: 'contact@thebookweave.com',
  sellerAddress: '',
  sellerGstin: '',
  allowNewAuthorSubmissions: true,
  autoApproveReviews: true,
  usdRate: 0.012,
  eurRate: 0.011,
  gbpRate: 0.0094,
  siteTitle: '',
  siteDescription: '',
})

onMounted(async () => {
  try {
    const res = await adminApi<{ data: any }>('/settings')
    const s = res.data
    form.paymentMode = s.paymentMode
    form.defaultRoyaltyPercent = s.defaultRoyaltyPercent
    form.taxEnabled = s.taxEnabled
    form.taxLabel = s.taxLabel
    form.taxRatePercent = s.taxRatePercent
    form.sellerLegalName = s.sellerLegalName
    form.sellerEmail = s.sellerEmail
    form.sellerAddress = s.sellerAddress
    form.sellerGstin = s.sellerGstin
    form.allowNewAuthorSubmissions = s.allowNewAuthorSubmissions
    form.autoApproveReviews = s.autoApproveReviews
    form.usdRate = s.exchangeRates?.USD ?? 0.012
    form.eurRate = s.exchangeRates?.EUR ?? 0.011
    form.gbpRate = s.exchangeRates?.GBP ?? 0.0094
    form.siteTitle = s.seoDefaults?.siteTitle || ''
    form.siteDescription = s.seoDefaults?.siteDescription || ''
  } catch (err: any) {
    ElMessage.error(err?.message || 'Failed to load settings')
  } finally {
    loading.value = false
  }
})

async function save() {
  saving.value = true
  try {
    await adminApi('/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        paymentMode: form.paymentMode,
        defaultRoyaltyPercent: form.defaultRoyaltyPercent,
        taxEnabled: form.taxEnabled,
        taxLabel: form.taxLabel,
        taxRatePercent: form.taxRatePercent,
        sellerLegalName: form.sellerLegalName,
        sellerEmail: form.sellerEmail,
        sellerAddress: form.sellerAddress,
        sellerGstin: form.sellerGstin,
        allowNewAuthorSubmissions: form.allowNewAuthorSubmissions,
        autoApproveReviews: form.autoApproveReviews,
        exchangeRates: { USD: form.usdRate, EUR: form.eurRate, GBP: form.gbpRate },
        seoDefaults: { siteTitle: form.siteTitle, siteDescription: form.siteDescription },
      }),
    })
    ElMessage.success('Settings saved')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Save failed')
  } finally {
    saving.value = false
  }
}
</script>

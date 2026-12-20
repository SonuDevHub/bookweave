<template>
  <PageShell :show-back="true">
    <section v-loading="loading">
      <div class="pagebordersection">
        <div class="pagebordersectionheading">
          <span>Revenue Entry Details</span>
          <StatusTag :status="entry.status === 'paid' ? 'positive' : 'pending'" :label="(entry.status || '').replace(/_/g, ' ')" />
        </div>
        <el-form label-position="top">
          <el-row :gutter="20">
            <el-col :md="8" :xs="24"><el-form-item label="Author"><span class="view-large-content">{{ entry.authorId?.name || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="8" :xs="24"><el-form-item label="Book"><span class="view-large-content">{{ entry.bookId?.title || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="8" :xs="24">
              <div class="frightupdatebtn">
                <RouterLink v-if="auth.can('revenue', 'edit')" :to="`/revenue/edit/${entry._id}`">
                  <AppButton variant="primary"><Pencil :size="14" style="margin-right: 5px" /> Update</AppButton>
                </RouterLink>
              </div>
            </el-col>
            <el-col :md="6" :xs="12"><el-form-item label="Period"><span class="view-value">{{ entry.periodMonth || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="6" :xs="12"><el-form-item label="Channel"><span class="view-value">{{ entry.channel || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="6" :xs="12"><el-form-item label="Units Sold"><span class="view-value bw-tabular">{{ entry.unitsSold ?? 0 }}</span></el-form-item></el-col>
            <el-col :md="6" :xs="12"><el-form-item label="Source"><span class="code-badge">{{ entry.source || 'NA' }}</span></el-form-item></el-col>
            <el-col :md="8" :xs="12"><el-form-item label="Gross Sales"><span class="view-large-content bw-tabular">{{ formatMoney(entry.grossAmountMinor, entry.currency) }}</span></el-form-item></el-col>
            <el-col :md="8" :xs="12"><el-form-item label="Royalty Rate"><span class="view-value">{{ entry.royaltyRatePercent }}%</span></el-form-item></el-col>
            <el-col :md="8" :xs="12"><el-form-item label="Author Royalty"><span class="view-large-content bw-tabular" style="color: var(--bw-primary)">{{ formatMoney(entry.royaltyAmountMinor, entry.currency) }}</span></el-form-item></el-col>
            <el-col :span="24"><el-form-item label="Notes"><span class="view-value" style="font-weight: 400">{{ entry.notes || 'NA' }}</span></el-form-item></el-col>
          </el-row>
        </el-form>
      </div>
      <div class="pagebordersection">
        <div class="pagebordersectionheading"><span>Record Information</span></div>
        <el-form label-position="top">
          <el-row :gutter="20">
            <el-col :md="12" :xs="24"><el-form-item label="Created At"><span class="view-value">{{ formatDateTime(entry.createdAt) }}</span></el-form-item></el-col>
            <el-col :md="12" :xs="24"><el-form-item label="Updated At"><span class="view-value">{{ formatDateTime(entry.updatedAt) }}</span></el-form-item></el-col>
          </el-row>
        </el-form>
      </div>
      <div class="actions-centered">
        <RouterLink to="/revenue"><AppButton variant="neutral"><ArrowLeft :size="15" style="margin-right: 6px" /> Back</AppButton></RouterLink>
      </div>
    </section>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, Pencil } from 'lucide-vue-next'
import { adminApi, formatMoney } from '@/api/client'
import { formatDateTime } from '@/utils/format'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import AppButton from '@/components/Button/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'

defineOptions({ name: 'RevenueView' })
const route = useRoute()
const auth = useAdminAuthStore()
const loading = ref(true)
const entry = ref<any>({})

onMounted(async () => {
  try {
    const res = await adminApi<{ data: any }>(`/revenue/${route.params.id}`)
    entry.value = res.data || {}
  } finally { loading.value = false }
})
</script>

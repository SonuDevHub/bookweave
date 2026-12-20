<template>
  <PageShell title="Overview" description="Live snapshot of publishing, authors, enquiries, and revenue.">
    <template #actions>
      <AppButton variant="neutral" :loading="loading" @click="load">
        <RefreshCw :size="14" style="margin-right: 6px" /> Refresh
      </AppButton>
    </template>

    <el-skeleton v-if="loading && !summary" :rows="8" animated />

    <template v-else-if="summary">
      <div class="bw-stat-grid">
        <div class="bw-stat-card"><span>Published Books</span><strong>{{ summary.counts.publishedBooks }}</strong></div>
        <div class="bw-stat-card"><span>Pending Review</span><strong style="color: #9e6b1b">{{ summary.counts.pendingSubmissions }}</strong></div>
        <div class="bw-stat-card"><span>Gross Revenue (INR)</span><strong>{{ formatMoney(summary.revenue.grossRevenueMinor) }}</strong></div>
        <div class="bw-stat-card"><span>Unpaid Royalties</span><strong style="color: var(--bw-primary)">{{ formatMoney(summary.revenue.unpaidRoyaltyMinor) }}</strong></div>
        <div class="bw-stat-card"><span>Authors</span><strong>{{ summary.counts.totalAuthors }}</strong></div>
        <div class="bw-stat-card"><span>Registered Users</span><strong>{{ summary.counts.totalUsers }}</strong></div>
        <div class="bw-stat-card"><span>Orders</span><strong>{{ summary.counts.totalOrders }}</strong></div>
        <div class="bw-stat-card"><span>Newsletter Subscribers</span><strong>{{ summary.counts.newsletterCount || 0 }}</strong></div>
      </div>

      <el-row :gutter="16">
        <el-col :md="12" :sm="24" :xs="24">
          <div class="pagebordersection">
            <div class="pagebordersectionheading">
              <span>Submissions Awaiting Review</span>
              <RouterLink v-if="auth.can('books', 'view')" to="/books" style="font-size: 12px">View all →</RouterLink>
            </div>
            <DataTable :data="summary.pendingBooks" :columns="bookCols" :show-pagination="false">
              <template #title="{ row }">
                <RouterLink :to="`/books/view/${row._id}`" style="color: var(--bw-primary); font-weight: 600">{{ row.title }}</RouterLink>
              </template>
              <template #submittedAt="{ row }">{{ formatShortDate(row.submittedAt) }}</template>
            </DataTable>
          </div>
        </el-col>

        <el-col :md="12" :sm="24" :xs="24">
          <div class="pagebordersection">
            <div class="pagebordersectionheading">
              <span>Recent Enquiries</span>
              <RouterLink v-if="auth.can('enquiries', 'view')" to="/enquiries" style="font-size: 12px">Manage →</RouterLink>
            </div>
            <DataTable :data="summary.recentEnquiries" :columns="enqCols" :show-pagination="false">
              <template #authorName="{ row }">
                <RouterLink :to="`/enquiries/view/${row._id}`" style="color: var(--bw-primary); font-weight: 600">{{ row.authorName }}</RouterLink>
              </template>
              <template #status="{ row }">
                <StatusTag :status="row.status === 'closed' ? 'positive' : row.status === 'new' ? 'pending' : 'info'" :label="row.status" />
              </template>
              <template #createdAt="{ row }">{{ formatShortDate(row.createdAt) }}</template>
            </DataTable>
          </div>
        </el-col>
      </el-row>
    </template>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RefreshCw } from 'lucide-vue-next'
import { adminApi, formatMoney } from '@/api/client'
import { formatShortDate } from '@/utils/format'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import AppButton from '@/components/Button/index.vue'
import DataTable from '@/components/DataTable/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'

const auth = useAdminAuthStore()
const loading = ref(true)
const summary = ref<any>(null)

const bookCols = [
  { label: 'Title', slot: 'title', minWidth: 160 },
  { label: 'Author', prop: 'author', minWidth: 120 },
  { label: 'Submitted', slot: 'submittedAt', width: 115, align: 'center' as const },
]

const enqCols = [
  { label: 'Author', slot: 'authorName', minWidth: 140 },
  { label: 'Status', slot: 'status', width: 120, align: 'center' as const },
  { label: 'Date', slot: 'createdAt', width: 115, align: 'center' as const },
]

async function load() {
  loading.value = true
  try {
    const res = await adminApi<{ data: any }>('/dashboard/summary')
    summary.value = res.data
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <PageShell :show-back="true">
    <TabsPanel v-model="activeTab">
      <el-tab-pane label="Profile" name="profile">
        <section v-loading="loading">
          <el-form label-position="top">
            <div class="pagebordersection">
              <div class="pagebordersectionheading">
                <span>Account Profile</span>
                <StatusTag :status="user.isBlocked ? 'negative' : 'positive'" :label="user.isBlocked ? 'Blocked' : 'Active'" />
              </div>

              <el-row :gutter="20">
                <el-col :md="12" :sm="12" :xs="24">
                  <div style="display: flex; align-items: center; gap: 14px; margin-bottom: 16px">
                    <AppAvatar :name="user.name" :src="user.profileImage?.url" :color="user.avatarColor" size="lg" />
                    <div>
                      <div class="view-large-content">{{ user.name || 'NA' }}</div>
                      <div class="bw-muted" style="font-size: 13px">{{ user.email }}</div>
                    </div>
                  </div>
                </el-col>
                <el-col :md="12" :sm="12" :xs="24">
                  <div class="frightupdatebtn">
                    <RouterLink v-if="auth.can('users', 'edit') && user._id" :to="`/users/edit/${user._id}`">
                      <AppButton variant="primary"><Pencil :size="15" style="margin-right: 5px" /> Update</AppButton>
                    </RouterLink>
                    <AppButton v-if="auth.can('users', 'edit')" :variant="user.isBlocked ? 'outline' : 'danger'" @click="toggleBlock">
                      {{ user.isBlocked ? 'Unblock Account' : 'Block Account' }}
                    </AppButton>
                  </div>
                </el-col>
              </el-row>

              <el-row :gutter="20">
                <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Account Type"><StatusTag :status="user.isAuthor ? 'info' : 'pending'" :label="user.isAuthor ? 'Author' : 'Reader'" /></el-form-item></el-col>
                <el-col v-if="user.isAuthor" :md="6" :sm="12" :xs="24"><el-form-item label="Website Author Profile"><StatusTag :status="user.authorProfile?.showOnWebsite !== false ? 'positive' : 'pending'" :label="user.authorProfile?.showOnWebsite !== false ? 'Shown' : 'Hidden'" /></el-form-item></el-col>
                <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Email Verification"><StatusTag :status="user.emailVerified ? 'positive' : 'pending'" :label="user.emailVerified ? 'Verified' : 'Unverified'" /></el-form-item></el-col>
                <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Phone"><span class="view-value">{{ user.phone || 'NA' }}</span></el-form-item></el-col>
                <el-col :md="6" :sm="12" :xs="24"><el-form-item label="Locale / Currency"><span class="view-value">{{ user.preferredLocale || 'en' }} · {{ user.preferredCurrency || 'INR' }}</span></el-form-item></el-col>
              </el-row>
            </div>

            <div class="pagebordersection">
              <div class="pagebordersectionheading"><span>Record Information</span></div>
              <el-row :gutter="20">
                <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Joined"><span class="view-value">{{ formatDateTime(user.createdAt) }}</span></el-form-item></el-col>
                <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Last Login"><span class="view-value">{{ user.lastLoginAt ? formatDateTime(user.lastLoginAt) : 'Never' }}</span></el-form-item></el-col>
                <el-col :md="8" :sm="12" :xs="24"><el-form-item label="Updated At"><span class="view-value">{{ formatDateTime(user.updatedAt) }}</span></el-form-item></el-col>
              </el-row>
            </div>

            <div class="actions-centered">
              <RouterLink to="/users"><AppButton variant="neutral"><ArrowLeft :size="15" style="margin-right: 6px" /> Back</AppButton></RouterLink>
            </div>
          </el-form>
        </section>
      </el-tab-pane>

      <el-tab-pane :label="`Library (${(user.library || []).length})`" name="library" lazy>
        <DataTable :data="user.library || []" :columns="libraryCols" :show-pagination="false">
          <template #cover="{ row }">
            <div style="display: flex; align-items: center; justify-content: center">
              <img v-if="row.bookId?.coverImage?.url" :src="row.bookId.coverImage.url" style="width: 28px; height: 42px; object-fit: cover; border-radius: 3px; border: 1px solid var(--bw-border)" />
              <span v-else class="bw-muted" style="font-size: 12px">—</span>
            </div>
          </template>
          <template #book="{ row }">
            <span class="bw-cell-ellipsis" :title="row.bookId?.title || 'Removed Book'" style="font-weight: 600">{{ row.bookId?.title || 'Removed Book' }}</span>
          </template>
          <template #status="{ row }"><StatusTag status="info" :label="(row.status || 'saved').replace(/_/g, ' ')" /></template>
        </DataTable>
      </el-tab-pane>

      <el-tab-pane :label="`Orders (${(user.orders || []).length})`" name="orders" lazy>
        <DataTable :data="user.orders || []" :columns="orderCols" :show-pagination="false">
          <template #orderNumber="{ row }"><RouterLink :to="`/orders/view/${row._id}`" class="code-badge">{{ row.orderNumber }}</RouterLink></template>
          <template #total="{ row }"><span class="bw-tabular">{{ formatMoney(row.totalMinor, row.currency) }}</span></template>
          <template #status="{ row }"><StatusTag :status="row.paymentStatus === 'paid' ? 'positive' : 'pending'" :label="(row.paymentStatus || '').replace(/_/g, ' ')" /></template>
        </DataTable>
      </el-tab-pane>

      <el-tab-pane :label="`Reviews (${(user.reviews || []).length})`" name="reviews" lazy>
        <DataTable :data="user.reviews || []" :columns="reviewCols" :show-pagination="false">
          <template #book="{ row }">{{ row.bookId?.title || 'NA' }}</template>
          <template #verified="{ row }"><StatusTag :status="row.isVerifiedPurchase ? 'positive' : 'info'" :label="row.isVerifiedPurchase ? 'Verified' : 'Standard'" /></template>
          <template #status="{ row }"><StatusTag :status="row.status === 'approved' ? 'positive' : 'pending'" :label="row.status" /></template>
        </DataTable>
      </el-tab-pane>
    </TabsPanel>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, Pencil } from 'lucide-vue-next'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminApi, formatMoney } from '@/api/client'
import { formatDateTime } from '@/utils/format'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import TabsPanel from '@/components/TabsPanel/index.vue'
import DataTable from '@/components/DataTable/index.vue'
import AppAvatar from '@/components/Avatar/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'
import AppButton from '@/components/Button/index.vue'

defineOptions({ name: 'UsersView' })

const route = useRoute()
const auth = useAdminAuthStore()
const loading = ref(true)
const activeTab = ref('profile')
const user = ref<any>({})

const libraryCols = [
  { label: 'Cover', slot: 'cover', width: 76, align: 'center' as const, showOverflowTooltip: false },
  { label: 'Book', slot: 'book', minWidth: 220 },
  { label: 'Reading Status', slot: 'status', width: 160, align: 'center' as const },
  { label: 'Progress (%)', prop: 'progressPercent', width: 120, align: 'center' as const },
]

const orderCols = [
  { label: 'Order #', slot: 'orderNumber', minWidth: 165 },
  { label: 'Total', slot: 'total', width: 130, align: 'center' as const },
  { label: 'Status', slot: 'status', width: 195, align: 'center' as const },
]

const reviewCols = [
  { label: 'Book', slot: 'book', minWidth: 180 },
  { label: 'Rating', prop: 'rating', width: 80, align: 'center' as const },
  { label: 'Verified', slot: 'verified', width: 110, align: 'center' as const },
  { label: 'Status', slot: 'status', width: 110, align: 'center' as const },
  { label: 'Review', prop: 'body', minWidth: 220, showOverflowTooltip: true },
]

async function fetchDetail() {
  loading.value = true
  try {
    const res = await adminApi<{ data: any }>(`/users/${route.params.id}`)
    user.value = res.data || {}
  } catch (err: any) {
    ElMessage.error(err?.message || 'Failed to load user')
  } finally {
    loading.value = false
  }
}

async function toggleBlock() {
  const next = !user.value.isBlocked
  try {
    await ElMessageBox.confirm(
      `${next ? 'Block' : 'Unblock'} "${user.value.name}"?`,
      'Confirm Status Change',
      { type: 'warning', confirmButtonText: next ? 'Block' : 'Unblock', cancelButtonText: 'Cancel' }
    )
    await adminApi(`/users/${route.params.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isBlocked: next }),
    })
    ElMessage.success(next ? 'User blocked' : 'User unblocked')
    await fetchDetail()
  } catch (err: any) {
    if (err !== 'cancel' && err?.message) ElMessage.error(err.message)
  }
}

onMounted(fetchDetail)
</script>

<template>
  <div>
    <section class="bw-page-head">
      <div class="bw-container bw-studio-head">
        <div>
          <p class="bw-eyebrow">Author Studio</p>
          <h1>Your books &amp; transparent royalties</h1>
          <p class="bw-lead">
            Submit manuscripts for publishing, check editorial feedback, and monitor monthly earnings updated by BookWeave.
          </p>
        </div>
        <BwButton v-if="auth.isAuthor" to="/author/publish" variant="primary" size="lg">
          <Plus :size="16" /> Publish a New Book
        </BwButton>
      </div>
    </section>

    <section class="bw-section bw-section--compact">
      <div class="bw-container">
        <div v-if="!auth.isAuthor" class="bw-surface-card bw-activate-card">
          <h2 class="bw-serif">Activate your Author Profile</h2>
          <p class="bw-muted">Set the author or pen name readers will see on your book pages and royalty statements.</p>
          <form class="bw-form" @submit.prevent="activateAuthor">
            <BwInput v-model="activateForm.penName" label="Author / Pen Name" required />
            <BwInput v-model="activateForm.designation" label="Designation" placeholder="Author, Poet, Educator..." />
            <BwInput v-model="activateForm.bio" type="textarea" :rows="3" label="Short Bio" />
            <div>
              <BwButton variant="primary" size="lg" native-type="submit" :loading="activating">
                Activate Author Studio
              </BwButton>
            </div>
          </form>
        </div>

        <div v-else-if="loading" class="bw-kpi-row">
          <div v-for="n in 4" :key="n" class="bw-kpi-skel" />
        </div>

        <template v-else>
          <div class="bw-kpi-row">
            <div class="bw-kpi">
              <span class="bw-kpi__icon"><IndianRupee :size="18" /></span>
              <span class="bw-kpi__label">Total Royalties Earned</span>
              <strong class="bw-tabular">{{ appStore.formatMinor(revenueSummary?.totalEarnedMinor || 0, 'INR') }}</strong>
            </div>
            <div class="bw-kpi">
              <span class="bw-kpi__icon is-warn"><Clock :size="18" /></span>
              <span class="bw-kpi__label">Pending Payout</span>
              <strong class="bw-tabular">{{ appStore.formatMinor(revenueSummary?.pendingMinor || 0, 'INR') }}</strong>
            </div>
            <div class="bw-kpi">
              <span class="bw-kpi__icon is-ok"><CheckCircle2 :size="18" /></span>
              <span class="bw-kpi__label">Paid Out</span>
              <strong class="bw-tabular">{{ appStore.formatMinor(revenueSummary?.paidOutMinor || 0, 'INR') }}</strong>
            </div>
            <div class="bw-kpi">
              <span class="bw-kpi__icon is-teal"><BookOpen :size="18" /></span>
              <span class="bw-kpi__label">Total Books</span>
              <strong class="bw-tabular">{{ books.length }}</strong>
            </div>
          </div>

          <BwTabs v-model="activeTab" :tabs="studioTabs" style="margin: 28px 0 22px" />

          <template v-if="activeTab === 'books'">
            <div v-if="books.length" class="bw-table-wrap">
              <table class="bw-studio-table">
                <thead>
                  <tr>
                    <th style="width: 76px">Cover</th>
                    <th>Book</th>
                    <th>Status</th>
                    <th>Editorial Feedback</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in books" :key="row.id">
                    <td>
                      <div class="bw-cover-cell">
                        <img v-if="row.coverImage?.url" :src="row.coverImage.url" :alt="row.title" />
                        <span v-else class="bw-muted">—</span>
                      </div>
                    </td>
                    <td :title="bookRowTooltip(row)">
                      <span class="bw-td-ellipsis"><strong>{{ row.title }}</strong></span>
                    </td>
                    <td>
                      <BwBadge :tone="statusTone(row.publishingStatus)" :title="row.publishingStatus.replace(/_/g, ' ')" size="sm">
                        {{ row.publishingStatus.replace(/_/g, ' ') }}
                      </BwBadge>
                    </td>
                    <td :title="row.reviewNotes || ''"><span class="bw-muted bw-td-ellipsis" style="font-size: 13px">{{ row.reviewNotes || '—' }}</span></td>
                    <td>
                      <div class="bw-row-actions">
                        <BwButton v-if="row.isPublished" :to="`/books/${row.slug}`" variant="neutral" size="sm">View Live</BwButton>
                        <BwButton
                          v-if="['draft', 'changes_requested'].includes(row.publishingStatus)"
                          variant="primary"
                          size="sm"
                          @click="submitDraft(row)"
                        >
                          Submit
                        </BwButton>
                        <BwButton
                          v-if="row.publishingStatus === 'draft'"
                          variant="danger"
                          size="sm"
                          @click="deleteDraft(row)"
                        >
                          Delete
                        </BwButton>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-else class="bw-empty-box">
              <BookOpen :size="30" />
              <h3 class="bw-serif">You haven't submitted a book yet</h3>
              <BwButton to="/author/publish" variant="primary">Publish Your First Book</BwButton>
            </div>
          </template>

          <template v-else-if="activeTab === 'revenue'">
            <div v-if="(revenueSummary?.monthly || []).length" class="bw-surface-card bw-chart-card">
              <h3 class="bw-serif">Monthly Royalty Earnings</h3>
              <div class="bw-bars">
                <div v-for="m in revenueSummary.monthly" :key="m._id" class="bw-bar-col">
                  <span class="bw-bar-val bw-tabular">{{ appStore.formatMinor(m.royaltyMinor, 'INR') }}</span>
                  <div class="bw-bar" :style="{ height: `${Math.max(8, Math.round((m.royaltyMinor / maxMonthlyRoyalty) * 140))}px` }" />
                  <small>{{ m._id }}</small>
                </div>
              </div>
            </div>

            <div class="bw-ledger-head">
              <h3 class="bw-serif">Revenue Ledger (Updated by Admin)</h3>
              <BwButton v-if="revenueEntries.length" variant="outline" size="sm" @click="exportRoyaltyCsv">
                <Download :size="14" /> Export CSV Statement
              </BwButton>
            </div>

            <div v-if="revenueEntries.length" class="bw-table-wrap">
              <table class="bw-studio-table">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Book</th>
                    <th>Channel</th>
                    <th>Units</th>
                    <th>Gross</th>
                    <th>Your Royalty</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in revenueEntries" :key="row._id || row.id">
                    <td class="bw-tabular">{{ row.periodMonth }}</td>
                    <td><strong>{{ row.bookTitle }}</strong></td>
                    <td>{{ String(row.channel || '').replace(/_/g, ' ') }}</td>
                    <td class="bw-tabular">{{ row.unitsSold }}</td>
                    <td class="bw-tabular">{{ appStore.formatMinor(row.grossAmountMinor, row.currency) }}</td>
                    <td class="bw-tabular">
                      <strong style="color: var(--bw-primary)">{{ appStore.formatMinor(row.royaltyAmountMinor, row.currency) }}</strong>
                      <small class="bw-muted"> ({{ row.royaltyRatePercent }}%)</small>
                    </td>
                    <td>
                      <BwBadge :tone="row.status === 'paid' ? 'success' : 'warning'" size="sm">
                        {{ String(row.status || '').replace(/_/g, ' ') }}
                      </BwBadge>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-else class="bw-empty-box">
              <p class="bw-muted" style="margin: 0">Revenue entries updated by the BookWeave team will appear here.</p>
            </div>

            <template v-if="(revenueSummary?.recentPayouts || []).length">
              <h3 class="bw-serif" style="margin: 28px 0 12px; font-size: 22px">Payout History</h3>
              <div class="bw-table-wrap">
                <table class="bw-studio-table">
                  <thead>
                    <tr>
                      <th>Payout #</th>
                      <th>Period</th>
                      <th>Amount</th>
                      <th>Reference</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="row in revenueSummary.recentPayouts" :key="row._id || row.payoutNumber">
                      <td class="bw-tabular" style="font-weight: 600">{{ row.payoutNumber }}</td>
                      <td>{{ row.periodLabel }}</td>
                      <td class="bw-tabular"><strong>{{ appStore.formatMinor(row.amountMinor, row.currency) }}</strong></td>
                      <td>{{ row.reference || '—' }}</td>
                      <td><BwBadge :tone="row.status === 'paid' ? 'success' : 'neutral'" size="sm">{{ row.status }}</BwBadge></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </template>
          </template>

          <template v-else>
            <div class="bw-surface-card bw-profile-card">
              <form class="bw-form" @submit.prevent="saveProfile">
                <h3 class="bw-serif">Public Author Profile</h3>
                <div class="bw-two">
                  <BwInput v-model="profileForm.name" label="Author Name" />
                  <BwInput v-model="profileForm.designation" label="Designation" />
                </div>
                <BwInput v-model="profileForm.bio" type="textarea" :rows="4" label="Biography" />
                <BwInput v-model="profileForm.websiteUrl" label="Website" placeholder="https://..." />

                <hr class="bw-divider" style="margin: 8px 0" />
                <h3 class="bw-serif">Payout Preferences (for royalty transfers)</h3>
                <div class="bw-two">
                  <BwInput v-model="profileForm.accountHolder" label="Account Holder" />
                  <BwInput v-model="profileForm.upiId" label="UPI ID" placeholder="name@bank" />
                  <BwInput v-model="profileForm.bankName" label="Bank Name" />
                  <BwInput v-model="profileForm.ifscCode" label="IFSC Code" />
                </div>
                <div>
                  <BwButton variant="primary" size="lg" native-type="submit" :loading="savingProfile">
                    Save Profile
                  </BwButton>
                </div>
              </form>
            </div>
          </template>
        </template>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { BookOpen, CheckCircle2, Clock, Download, IndianRupee, Plus } from 'lucide-vue-next'
import { ElMessage, ElMessageBox } from 'element-plus'
import { apiRequest } from '@/api/client'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'
import BwButton from '@/components/ui/BwButton.vue'
import BwBadge from '@/components/ui/BwBadge.vue'
import BwInput from '@/components/ui/BwInput.vue'
import BwTabs from '@/components/ui/BwTabs.vue'

const route = useRoute()
const auth = useAuthStore()
const appStore = useAppStore()

const activeTab = ref(String(route.query.tab || 'books'))
const loading = ref(true)
const activating = ref(false)
const savingProfile = ref(false)

const activateForm = reactive({
  penName: auth.user?.name || '',
  designation: 'Author',
  bio: '',
})

const books = ref<any[]>([])
const revenueSummary = ref<any>(null)
const revenueEntries = ref<any[]>([])
const profileForm = reactive({
  name: '',
  designation: '',
  bio: '',
  websiteUrl: '',
  accountHolder: '',
  bankName: '',
  accountLast4: '',
  ifscCode: '',
  upiId: '',
})

const studioTabs = computed(() => [
  { label: 'My Books & Submissions', value: 'books', count: books.value.length },
  { label: 'Revenue & Payouts', value: 'revenue', count: revenueEntries.value.length },
  { label: 'Profile & Payout Details', value: 'profile' },
])

const maxMonthlyRoyalty = computed(() => {
  const list = revenueSummary.value?.monthly || []
  return Math.max(1, ...list.map((m: any) => Number(m.royaltyMinor || 0)))
})

function bookRowTooltip(row: any): string {
  const genres = Array.isArray(row?.genres) ? row.genres.filter(Boolean) : row?.genre ? [String(row.genre)] : []
  return genres.length ? `${row.title} · ${genres.join(', ')}` : String(row.title || '')
}

function statusTone(status: string): 'success' | 'warning' | 'danger' | 'teal' {
  if (status === 'published' || status === 'approved') return 'success'
  if (status === 'submitted' || status === 'under_review') return 'teal'
  if (status === 'changes_requested' || status === 'rejected') return 'danger'
  return 'warning'
}

async function loadStudio() {
  if (!auth.isAuthor) {
    loading.value = false
    return
  }
  loading.value = true
  try {
    const [bRes, revSum, revEnt, profRes] = await Promise.all([
      apiRequest<{ data: any[] }>('/author/books'),
      apiRequest<{ data: any }>('/author/revenue/summary'),
      apiRequest<{ data: any[] }>('/author/revenue/entries'),
      apiRequest<{ data: any }>('/author/profile'),
    ])
    books.value = bRes.data || []
    revenueSummary.value = revSum.data
    revenueEntries.value = revEnt.data || []
    const p = profRes.data
    if (p) {
      profileForm.name = p.name || ''
      profileForm.designation = p.designation || ''
      profileForm.bio = p.bio || ''
      profileForm.websiteUrl = p.websiteUrl || ''
      profileForm.accountHolder = p.payoutDetails?.accountHolder || ''
      profileForm.bankName = p.payoutDetails?.bankName || ''
      profileForm.accountLast4 = p.payoutDetails?.accountLast4 || ''
      profileForm.ifscCode = p.payoutDetails?.ifscCode || ''
      profileForm.upiId = p.payoutDetails?.upiId || ''
    }
  } catch (err: any) {
    ElMessage.error(err?.message || 'Unable to load Author Studio')
  } finally {
    loading.value = false
  }
}

async function exportRoyaltyCsv() {
  try {
    const res = await fetch('/api/author/revenue/export', { credentials: 'include' })
    if (!res.ok) throw new Error('Unable to export royalty statement')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'bookweave-royalty-statement.csv'
    a.click()
    URL.revokeObjectURL(url)
  } catch (err: any) {
    ElMessage.error(err?.message || 'CSV export failed')
  }
}

async function activateAuthor() {
  if (activateForm.penName.trim().length < 2) {
    ElMessage.warning('Please enter your author / pen name.')
    return
  }
  activating.value = true
  try {
    await apiRequest('/author/activate', {
      method: 'POST',
      body: JSON.stringify(activateForm),
    })
    await auth.fetchMe()
    ElMessage.success('Author Studio activated!')
    await loadStudio()
  } catch (err: any) {
    ElMessage.error(err?.message || 'Could not activate author profile.')
  } finally {
    activating.value = false
  }
}

async function submitDraft(book: any) {
  await apiRequest(`/author/books/${book.id}/submit`, { method: 'POST' })
  ElMessage.success('Submitted for review!')
  await loadStudio()
}

async function deleteDraft(book: any) {
  try {
    await ElMessageBox.confirm(`Delete draft "${book.title}"?`, 'Confirm Delete', { type: 'warning' })
    await apiRequest(`/author/books/${book.id}`, { method: 'DELETE' })
    ElMessage.success('Draft deleted.')
    await loadStudio()
  } catch {
    // cancelled
  }
}

async function saveProfile() {
  savingProfile.value = true
  try {
    await apiRequest('/author/profile', {
      method: 'PATCH',
      body: JSON.stringify({
        name: profileForm.name,
        designation: profileForm.designation,
        bio: profileForm.bio,
        websiteUrl: profileForm.websiteUrl,
        payoutDetails: {
          accountHolder: profileForm.accountHolder,
          bankName: profileForm.bankName,
          accountLast4: profileForm.accountLast4,
          ifscCode: profileForm.ifscCode,
          upiId: profileForm.upiId,
        },
      }),
    })
    ElMessage.success('Author profile saved.')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Failed to save profile.')
  } finally {
    savingProfile.value = false
  }
}

onMounted(loadStudio)
</script>

<style scoped lang="scss">
.bw-studio-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 20px;
  flex-wrap: wrap;
}

.bw-activate-card {
  max-width: 560px;
  margin: 0 auto;
  padding: 32px;

  h2 { font-size: 28px; margin-bottom: 8px; }
  p { margin: 0 0 22px; font-size: 14.5px; }
}

.bw-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.bw-kpi-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.bw-kpi-skel {
  height: 118px;
  border-radius: var(--bw-radius-lg);
  background: var(--bw-surface-muted);
}

.bw-kpi {
  padding: 20px 22px;
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius);
  background: #fff;
  box-shadow: var(--bw-shadow-xs);
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: transform 220ms var(--bw-ease), box-shadow 220ms var(--bw-ease);

  &:hover {
    transform: translateY(-2px);
    box-shadow: var(--bw-shadow-sm);
  }

  strong { font-size: 26px; font-weight: 600; color: var(--bw-ink); }
}

.bw-kpi__icon {
  width: 36px;
  height: 36px;
  border-radius: 9px;
  background: var(--bw-primary-soft);
  color: var(--bw-primary);
  display: grid;
  place-items: center;
  margin-bottom: 4px;

  &.is-warn { background: var(--bw-warning-soft); color: var(--bw-warning); }
  &.is-ok { background: var(--bw-success-soft); color: var(--bw-success); }
  &.is-teal { background: var(--bw-secondary-soft); color: var(--bw-secondary); }
}

.bw-kpi__label {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--bw-muted);
}

.bw-table-wrap {
  width: 100%;
  overflow-x: auto;
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius-lg);
  background: #fff;
}

.bw-studio-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  min-width: 760px;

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

.bw-cover-cell {
  display: flex;
  align-items: center;
  justify-content: center;

  img {
    width: 34px;
    height: 50px;
    object-fit: cover;
    border-radius: 4px;
    border: 1px solid var(--bw-border);
    flex-shrink: 0;
  }
}

.bw-row-actions {
  display: inline-flex;
  gap: 8px;
  justify-content: center;
}

.bw-chart-card {
  padding: 24px;
  h3 { font-size: 22px; margin-bottom: 18px; }
}

.bw-bars {
  display: flex;
  align-items: flex-end;
  gap: 18px;
  min-height: 190px;
  overflow-x: auto;
  padding-bottom: 6px;
}

.bw-bar-col {
  min-width: 72px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.bw-bar-val { font-size: 11.5px; color: var(--bw-muted); }

.bw-bar {
  width: 38px;
  border-radius: 6px 6px 0 0;
  background: var(--bw-primary);
  transition: height 350ms var(--bw-ease);
}

.bw-ledger-head {
  margin: 28px 0 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  h3 { font-size: 22px; }
}

.bw-profile-card {
  max-width: 760px;
  padding: 28px;
  h3 { font-size: 22px; }
}

.bw-two {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.bw-empty-box {
  padding: 48px 24px;
  text-align: center;
  border: 1px dashed var(--bw-border-strong);
  border-radius: var(--bw-radius-lg);
  background: var(--bw-cream-subtle);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: var(--bw-primary);

  h3 { font-size: 22px; }
}

@media (max-width: 820px) {
  .bw-kpi-row,
  .bw-two { grid-template-columns: 1fr 1fr; }
}

@media (max-width: 520px) {
  .bw-kpi-row,
  .bw-two { grid-template-columns: 1fr; }
}
</style>

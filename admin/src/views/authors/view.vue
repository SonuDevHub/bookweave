<template>
  <PageShell :show-back="true">
    <TabsPanel v-model="activeTab">
      <el-tab-pane label="Author Details" name="details">
        <section v-loading="loading">
          <el-form label-position="top">
            <div class="pagebordersection">
              <div class="pagebordersectionheading">
                <span>Author Information</span>
                <StatusTag :status="author.isFeatured ? 'positive' : 'info'" :label="author.isFeatured ? 'Featured' : 'Standard'" />
              </div>
              <el-row :gutter="20">
                <el-col :md="12" :xs="24">
                  <el-form-item label="Photo"><AppAvatar :name="author.name || 'A'" :src="author.profileImage?.url || ''" size="xl" shape="rounded" /></el-form-item>
                </el-col>
                <el-col :md="12" :xs="24">
                  <div class="frightupdatebtn">
                    <RouterLink v-if="auth.can('authors', 'edit')" :to="`/authors/edit/${author._id}`">
                      <AppButton variant="primary"><Pencil :size="15" style="margin-right: 5px" /> Update</AppButton>
                    </RouterLink>
                  </div>
                </el-col>
                <el-col :md="8" :xs="24"><el-form-item label="Name"><span class="view-large-content">{{ author.name || 'NA' }}</span></el-form-item></el-col>
                <el-col :md="8" :xs="24"><el-form-item label="Designation"><span class="view-value">{{ author.designation || 'NA' }}</span></el-form-item></el-col>
                <el-col :md="8" :xs="24"><el-form-item label="Slug"><span class="code-badge">{{ author.slug || 'NA' }}</span></el-form-item></el-col>
                <el-col :span="24"><el-form-item label="Bio"><span class="view-value" style="font-weight: 400; white-space: pre-line">{{ author.bio || 'NA' }}</span></el-form-item></el-col>
              </el-row>
            </div>
            <div class="pagebordersection">
              <div class="pagebordersectionheading"><span>Record Information</span></div>
              <el-row :gutter="20">
                <el-col :md="12" :xs="24"><el-form-item label="Created At"><span class="view-value">{{ formatDateTime(author.createdAt) }}</span></el-form-item></el-col>
                <el-col :md="12" :xs="24"><el-form-item label="Updated At"><span class="view-value">{{ formatDateTime(author.updatedAt) }}</span></el-form-item></el-col>
              </el-row>
            </div>
            <div class="actions-centered">
              <RouterLink to="/authors"><AppButton variant="neutral"><ArrowLeft :size="15" style="margin-right: 6px" /> Back</AppButton></RouterLink>
            </div>
          </el-form>
        </section>
      </el-tab-pane>
      <el-tab-pane :label="`Books (${(author.books || []).length})`" name="books" lazy>
        <DataTable :data="author.books || []" :columns="bookCols" :show-pagination="false">
          <template #title="{ row }"><RouterLink :to="`/books/view/${row._id}`" style="color: var(--bw-primary); font-weight: 600">{{ row.title }}</RouterLink></template>
          <template #genres="{ row }">
            <div class="bw-genres-cell" :title="formatGenres(row).join(', ') || 'NA'">
              <span class="bw-genres-cell__first">{{ formatGenres(row)[0] || '—' }}</span>
              <span v-if="formatGenres(row).length > 1" class="bw-genres-cell__more">+{{ formatGenres(row).length - 1 }}</span>
            </div>
          </template>
          <template #status="{ row }"><StatusTag :status="row.isPublished ? 'positive' : 'pending'" :label="row.publishingStatus" /></template>
        </DataTable>
      </el-tab-pane>
    </TabsPanel>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, Pencil } from 'lucide-vue-next'
import { adminApi } from '@/api/client'
import { formatDateTime } from '@/utils/format'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import TabsPanel from '@/components/TabsPanel/index.vue'
import DataTable from '@/components/DataTable/index.vue'
import AppButton from '@/components/Button/index.vue'
import AppAvatar from '@/components/Avatar/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'

defineOptions({ name: 'AuthorView' })
const route = useRoute()
const auth = useAdminAuthStore()
const activeTab = ref('details')
const loading = ref(true)
const author = ref<any>({})
const bookCols = [
  { label: 'Title', slot: 'title', minWidth: 200 },
  { label: 'Genres', slot: 'genres', width: 170, align: 'center' as const, showOverflowTooltip: false },
  { label: 'Status', slot: 'status', width: 130, align: 'center' as const },
]

function formatGenres(row: any): string[] {
  if (Array.isArray(row?.genres) && row.genres.length) return row.genres.filter(Boolean)
  if (row?.genre) return [String(row.genre)]
  return []
}

onMounted(async () => {
  try {
    const res = await adminApi<{ data: any }>(`/authors/${route.params.id}`)
    author.value = res.data || {}
  } finally { loading.value = false }
})
</script>

<style scoped lang="scss">
.bw-genres-cell {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;

  &__first {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__more {
    flex-shrink: 0;
    padding: 1px 6px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--bw-ink-muted);
    background: var(--bw-cream-subtle);
    border: 1px solid var(--bw-border);
  }
}
</style>

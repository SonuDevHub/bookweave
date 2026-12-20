<template>
  <PageShell v-loading="detailLoading" :show-back="true">
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" autocomplete="off">
      <div class="pagebordersection">
        <div class="pagebordersectionheading">
          <span>{{ isEdit ? 'Update Book Information' : 'Book Information' }}</span>
          <StatusTag :status="form.publishingStatus === 'published' ? 'positive' : 'pending'" :label="form.publishingStatus.replace(/_/g, ' ')" />
        </div>

        <el-row :gutter="20">
          <el-col :md="12" :sm="24" :xs="24">
            <el-form-item label="Book Title" prop="title">
              <AppInput v-model="form.title" placeholder="Enter book title" clearable />
            </el-form-item>
          </el-col>
          <el-col :md="12" :sm="24" :xs="24">
            <el-form-item label="Subtitle" prop="subtitle">
              <AppInput v-model="form.subtitle" placeholder="Optional subtitle" clearable />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :md="7" :sm="12" :xs="24">
            <el-form-item label="Author" prop="selectedAuthorKey">
              <AppSelect
                v-model="form.selectedAuthorKey"
                :options="authorOptions"
                filterable
                clearable
                placeholder="Search & select author..."
                :loading="authorsLoading"
                @change="onAuthorPicked"
              />
            </el-form-item>
          </el-col>
          <el-col :md="9" :sm="12" :xs="24">
            <el-form-item label="Genres" prop="genres">
              <AppSelect
                v-model="form.genres"
                :options="genreOptions"
                multiple
                filterable
                clearable
                allow-create
                default-first-option
                :reserve-keyword="false"
                collapse-tags
                collapse-tags-tooltip
                :max-collapse-tags="2"
                placeholder="Select genres..."
                :loading="genresLoading"
              />
            </el-form-item>
          </el-col>
          <el-col :md="4" :sm="12" :xs="24">
            <el-form-item label="Language">
              <AppSelect v-model="form.language" :options="[{ label: 'English', value: 'en' }, { label: 'Hindi', value: 'hi' }]" />
            </el-form-item>
          </el-col>
          <el-col :md="4" :sm="12" :xs="24">
            <el-form-item label="ISBN">
              <AppInput v-model="form.isbn" placeholder="978-..." clearable />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="24">
            <el-form-item label="Description / Synopsis" prop="description">
              <AppInput v-model="form.description" type="textarea" :rows="5" placeholder="Write the book description..." />
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <div class="pagebordersection">
        <div class="pagebordersectionheading"><span>Pricing, Royalty &amp; Publishing Status</span></div>
        <el-row :gutter="20">
          <el-col :md="5" :sm="12" :xs="24">
            <el-form-item label="Edition Type">
              <el-switch v-model="form.isFree" active-text="Free" inactive-text="Paid" />
            </el-form-item>
          </el-col>
          <el-col v-if="!form.isFree" :md="5" :sm="12" :xs="24">
            <el-form-item label="Price (INR ₹)">
              <el-input-number v-model="form.priceINR" :min="1" :max="50000" class="w-100" />
            </el-form-item>
          </el-col>
          <el-col :md="5" :sm="12" :xs="24">
            <el-form-item label="Author Royalty (%)">
              <el-input-number v-model="form.royaltyRatePercent" :min="0" :max="100" class="w-100" />
            </el-form-item>
          </el-col>
          <el-col :md="4" :sm="12" :xs="24">
            <el-form-item label="Preview Pages">
              <el-input-number v-model="form.samplePages" :min="0" :max="30" class="w-100" />
            </el-form-item>
          </el-col>
          <el-col :md="5" :sm="12" :xs="24">
            <el-form-item label="Status">
              <AppSelect v-model="form.publishingStatus" :options="statusOptions" />
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <div class="pagebordersection">
        <div class="pagebordersectionheading"><span>Cover Image &amp; Private eBook PDF</span></div>
        <el-row :gutter="20">
          <el-col :md="12" :sm="24" :xs="24">
            <el-form-item label="Book Cover (JPG / PNG / WebP, max 5 MB)">
              <div style="display: flex; align-items: center; gap: 16px; flex-wrap: wrap">
                <img v-if="coverPreview" :src="coverPreview" alt="Cover preview" style="width: 72px; height: 108px; object-fit: cover; border-radius: 6px; border: 1px solid var(--bw-border)" />
                <label class="bw-file-pick">
                  <UploadCloud :size="16" /> {{ coverFile ? coverFile.name : 'Choose Cover Image' }}
                  <input type="file" accept="image/jpeg,image/png,image/webp" hidden @change="onCover" />
                </label>
              </div>
            </el-form-item>
          </el-col>
          <el-col :md="12" :sm="24" :xs="24">
            <el-form-item label="Digital PDF Edition (stored privately, max 50 MB)">
              <label class="bw-file-pick">
                <UploadCloud :size="16" /> {{ pdfFile ? pdfFile.name : existingPdfName || 'Choose PDF File' }}
                <input type="file" accept="application/pdf" hidden @change="pdfFile = ($event.target as HTMLInputElement).files?.[0] || null" />
              </label>
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <div class="pagebordersection">
        <div class="pagebordersectionheading">
          <span>Physical Bookstore Links</span>
          <AppButton size="small" variant="outline" @click="form.physicalLinks.push({ store: 'amazon', label: 'Amazon India', url: '' })">
            <Plus :size="14" style="margin-right: 4px" /> Add Link
          </AppButton>
        </div>
        <el-row v-for="(link, idx) in form.physicalLinks" :key="idx" :gutter="12" style="margin-bottom: 10px; align-items: center">
          <el-col :md="5" :sm="8" :xs="24">
            <AppSelect v-model="link.store" :options="storeOptions" />
          </el-col>
          <el-col :md="6" :sm="8" :xs="24">
            <AppInput v-model="link.label" placeholder="Button label" />
          </el-col>
          <el-col :md="11" :sm="8" :xs="20">
            <AppInput v-model="link.url" placeholder="https://..." />
          </el-col>
          <el-col :md="2" :sm="24" :xs="4">
            <AppButton size="small" variant="danger" class="table-icon-btn" @click="form.physicalLinks.splice(idx, 1)">
              <Trash2 :size="14" />
            </AppButton>
          </el-col>
        </el-row>
        <p v-if="!form.physicalLinks.length" class="bw-muted" style="margin: 0; font-size: 13px">No physical store links added.</p>
      </div>

      <div class="pagebordersection">
        <div class="pagebordersectionheading"><span>SEO Metadata Overrides (optional)</span></div>
        <el-row :gutter="20">
          <el-col :md="12" :sm="24" :xs="24">
            <el-form-item label="Meta Title"><AppInput v-model="form.metaTitle" maxlength="160" /></el-form-item>
          </el-col>
          <el-col :md="12" :sm="24" :xs="24">
            <el-form-item label="Meta Description"><AppInput v-model="form.metaDescription" type="textarea" :rows="2" maxlength="320" /></el-form-item>
          </el-col>
        </el-row>
      </div>

      <div class="actions-centered">
        <RouterLink to="/books">
          <AppButton variant="neutral"><ArrowLeft :size="15" style="margin-right: 6px" /> Cancel</AppButton>
        </RouterLink>
        <AppButton variant="primary" :loading="saving" @click="submit">
          <CheckCircle2 :size="15" style="margin-right: 6px" /> {{ isEdit ? 'Update Book' : 'Create Book' }}
        </AppButton>
      </div>
    </el-form>
  </PageShell>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, CheckCircle2, Plus, Trash2, UploadCloud } from 'lucide-vue-next'
import { ElMessage, type FormInstance } from 'element-plus'
import { adminApi } from '@/api/client'
import PageShell from '@/components/PageShell/index.vue'
import AppButton from '@/components/Button/index.vue'
import AppInput from '@/components/Input/index.vue'
import AppSelect from '@/components/Select/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'

defineOptions({ name: 'BookCreate' })

const route = useRoute()
const router = useRouter()
const formRef = ref<FormInstance>()
const bookId = computed(() => String(route.params.id || ''))
const enquiryId = computed(() => String(route.query.enquiryId || ''))
const isEdit = computed(() => Boolean(bookId.value))
const detailLoading = ref(false)
const authorsLoading = ref(false)
const genresLoading = ref(false)
const genreOptions = ref<string[]>([])
const authorOptions = ref<Array<{
  value: string
  label: string
  name: string
  email: string
  userId: string | null
  authorProfileId: string | null
  source: 'user' | 'author'
}>>([])
const saving = ref(false)
const coverFile = ref<File | null>(null)
const coverPreview = ref('')
const pdfFile = ref<File | null>(null)
const existingPdfName = ref('')

const form = reactive({
  title: '',
  subtitle: '',
  selectedAuthorKey: '',
  author: '',
  authorUserId: '',
  authorRef: '',
  genres: [] as string[],
  language: 'en',
  isbn: '',
  description: '',
  isFree: true,
  priceINR: 199,
  royaltyRatePercent: 70,
  samplePages: 8,
  publishingStatus: 'draft',
  metaTitle: '',
  metaDescription: '',
  physicalLinks: [] as Array<{ store: string; label: string; url: string }>,
})

const rules = {
  title: [{ required: true, message: 'Book title is required', trigger: 'blur' }],
  selectedAuthorKey: [{ required: true, message: 'Please select an author', trigger: 'change' }],
  genres: [{ type: 'array', required: true, min: 1, message: 'Select at least one genre', trigger: 'change' }],
  description: [{ required: true, message: 'Description is required', trigger: 'blur' }],
}

const statusOptions = [
  { label: 'Draft', value: 'draft' },
  { label: 'Published', value: 'published' },
  { label: 'Under Review', value: 'under_review' },
  { label: 'Changes Requested', value: 'changes_requested' },
  { label: 'Archived', value: 'archived' },
]

const storeOptions = [
  { label: 'Amazon', value: 'amazon' },
  { label: 'Flipkart', value: 'flipkart' },
  { label: 'Barnes & Noble', value: 'barnes_noble' },
  { label: 'Notion Press', value: 'notion_press' },
  { label: 'Other', value: 'other' },
]

function onCover(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (coverPreview.value && coverPreview.value.startsWith('blob:')) URL.revokeObjectURL(coverPreview.value)
  coverFile.value = file
  coverPreview.value = URL.createObjectURL(file)
}

function onAuthorPicked(val: string) {
  const picked = authorOptions.value.find((o) => o.value === val)
  if (!picked) {
    form.author = ''
    form.authorUserId = ''
    form.authorRef = ''
    return
  }
  form.author = picked.name
  form.authorUserId = picked.userId || ''
  form.authorRef = picked.authorProfileId || ''
}

async function loadGenreOptions() {
  genresLoading.value = true
  try {
    const res = await adminApi<{ data: string[] }>('/books/genre-options')
    genreOptions.value = res.data || []
  } catch (err: any) {
    ElMessage.error(err?.message || 'Unable to load genres')
  } finally {
    genresLoading.value = false
  }
}

async function loadAuthorOptions() {
  authorsLoading.value = true
  try {
    const res = await adminApi<{ data: typeof authorOptions.value }>('/books/author-options')
    authorOptions.value = res.data || []
  } catch (err: any) {
    ElMessage.error(err?.message || 'Unable to load authors')
  } finally {
    authorsLoading.value = false
  }
}

async function loadDetail() {
  detailLoading.value = true
  try {
    const res = await adminApi<{ data: any }>(`/books/${bookId.value}`)
    const b = res.data
    let matchedKey = ''
    if (b.submittedByUserId) {
      const byUser = authorOptions.value.find((o) => o.userId === String(b.submittedByUserId))
      if (byUser) matchedKey = byUser.value
    }
    if (!matchedKey && b.authorRef) {
      const byAuthor = authorOptions.value.find((o) => o.authorProfileId === String(b.authorRef))
      if (byAuthor) matchedKey = byAuthor.value
    }
    if (!matchedKey && b.author) {
      const byName = authorOptions.value.find((o) => o.name.toLowerCase() === String(b.author).toLowerCase())
      if (byName) matchedKey = byName.value
    }
    Object.assign(form, {
      title: b.title || '',
      subtitle: b.subtitle || '',
      selectedAuthorKey: matchedKey,
      author: b.author || '',
      authorUserId: b.submittedByUserId ? String(b.submittedByUserId) : '',
      authorRef: b.authorRef ? String(b.authorRef) : '',
      genres: Array.isArray(b.genres) && b.genres.length ? b.genres : b.genre ? [b.genre] : [],
      language: b.language || 'en',
      isbn: b.isbn || '',
      description: b.description || '',
      isFree: Boolean(b.isFree),
      priceINR: b.priceMinor ? b.priceMinor / 100 : 0,
      royaltyRatePercent: b.royaltyRatePercent ?? 70,
      samplePages: b.samplePdf?.previewPages ?? 8,
      publishingStatus: b.publishingStatus || (b.isPublished ? 'published' : 'draft'),
      metaTitle: b.metaTitle || '',
      metaDescription: b.metaDescription || '',
      physicalLinks: (b.physicalLinks || []).map((l: any) => ({ store: l.store || 'other', label: l.label || '', url: l.url || '' })),
    })
    coverPreview.value = b.coverImage?.url || ''
    existingPdfName.value = b.ebookFile?.originalName || ''
  } catch (err: any) {
    ElMessage.error(err?.message || 'Unable to load book')
    router.push('/books')
  } finally {
    detailLoading.value = false
  }
}

async function loadFromEnquiry() {
  if (!enquiryId.value || isEdit.value) return
  detailLoading.value = true
  try {
    const res = await adminApi<{ data: any }>(`/enquiries/${enquiryId.value}`)
    const e = res.data || {}
    const convUserId = e.convertedUserId && typeof e.convertedUserId === 'object' ? String(e.convertedUserId._id) : ''
    const convAuthorId = e.convertedAuthorId && typeof e.convertedAuthorId === 'object' ? String(e.convertedAuthorId._id) : ''
    let matchedKey = ''
    if (convUserId) {
      const byUser = authorOptions.value.find((o) => o.userId === convUserId)
      if (byUser) matchedKey = byUser.value
    }
    if (!matchedKey && convAuthorId) {
      const byAuthor = authorOptions.value.find((o) => o.authorProfileId === convAuthorId)
      if (byAuthor) matchedKey = byAuthor.value
    }
    if (!matchedKey && e.authorName) {
      const byName = authorOptions.value.find((o) => o.name.toLowerCase() === String(e.authorName).toLowerCase())
      if (byName) matchedKey = byName.value
    }
    if (matchedKey) onAuthorPicked(matchedKey)

    Object.assign(form, {
      title: e.bookTitle || '',
      selectedAuthorKey: matchedKey,
      genres: e.genre ? [e.genre] : [],
      language: e.language === 'hi' ? 'hi' : 'en',
      description: e.message || '',
      publishingStatus: 'draft',
    })
  } catch (err: any) {
    ElMessage.error(err?.message || 'Unable to load enquiry details')
  } finally {
    detailLoading.value = false
  }
}

async function submit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  if (!isEdit.value && !coverFile.value) {
    ElMessage.warning('Please upload a book cover image.')
    return
  }

  saving.value = true
  try {
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => {
      if (k === 'selectedAuthorKey' || v === null || v === undefined || v === '') return
      if (k === 'genres') fd.append(k, JSON.stringify(v))
      else if (k === 'physicalLinks') fd.append(k, JSON.stringify((v as any[]).filter((l) => l.label && l.url)))
      else fd.append(k, String(v))
    })
    if (coverFile.value) fd.append('coverImage', coverFile.value)
    if (pdfFile.value) fd.append('ebookPdf', pdfFile.value)
    if (!isEdit.value && enquiryId.value) fd.append('enquiryId', enquiryId.value)

    if (isEdit.value) {
      await adminApi(`/books/${bookId.value}`, { method: 'PATCH', body: fd })
      ElMessage.success('Book updated successfully')
      router.push('/books')
    } else {
      await adminApi('/books', { method: 'POST', body: fd })
      ElMessage.success('Book created successfully')
      router.push(enquiryId.value ? `/enquiries/view/${enquiryId.value}` : '/books')
    }
  } catch (err: any) {
    ElMessage.error(err?.message || 'Save failed')
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  await Promise.all([loadAuthorOptions(), loadGenreOptions()])
  if (isEdit.value) await loadDetail()
  else if (enquiryId.value) await loadFromEnquiry()
})
</script>

<style scoped lang="scss">
.bw-file-pick {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border: 1px dashed var(--bw-border);
  border-radius: 8px;
  background: var(--bw-cream-subtle);
  color: var(--bw-ink);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;

  &:hover { border-color: var(--bw-primary); color: var(--bw-primary); }
}
</style>

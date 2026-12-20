<template>
  <div>
    <section class="bw-page-head">
      <div class="bw-container">
        <p class="bw-eyebrow">Self-Publishing Wizard</p>
        <h1>Publish your book in 3 simple steps</h1>
        <p class="bw-lead">
          Save a draft anytime or submit straight to our editorial team for review and publishing.
        </p>
      </div>
    </section>

    <section class="bw-section bw-section--compact">
      <div class="bw-container bw-container--narrow">
        <ol class="bw-stepper">
          <li v-for="(s, idx) in stepLabels" :key="s" :class="{ 'is-active': step === idx, 'is-done': step > idx }">
            <span class="bw-stepper__num bw-tabular">{{ idx + 1 }}</span>
            <span class="bw-stepper__label">{{ s }}</span>
          </li>
        </ol>

        <div class="bw-surface-card bw-wiz-card">
          <!-- Step 1 -->
          <div v-show="step === 0" class="bw-form">
            <BwInput v-model="form.title" label="Book Title" :maxlength="180" placeholder="Enter your book title" required />
            <BwInput v-model="form.subtitle" label="Subtitle (optional)" :maxlength="240" placeholder="Short subtitle" />
            <div class="bw-wiz-grid">
              <BwSelect
                v-model="form.genres"
                label="Genres"
                placeholder="Select genres..."
                :options="genreOptions"
                multiple
                searchable
                clearable
                collapse-tags
                :max-collapse-tags="2"
                required
              />
              <BwSelect v-model="form.language" label="Language" :options="languageOptions" />
            </div>
            <BwInput v-model="form.isbn" label="ISBN (optional)" placeholder="978-..." />
            <BwInput
              v-model="form.description"
              type="textarea"
              :rows="6"
              :maxlength="5000"
              label="Synopsis / Description"
              placeholder="Write a compelling summary readers will see on your book page..."
              required
            />
          </div>

          <!-- Step 2 -->
          <div v-show="step === 1" class="bw-step2">
            <div class="bw-upload-grid">
              <div>
                <label class="bw-upload-label">Book Cover (JPG / PNG / WebP, max 5 MB) *</label>
                <label class="bw-dropzone">
                  <img v-if="coverPreview" :src="coverPreview" alt="Preview" class="bw-cover-preview" />
                  <template v-else>
                    <UploadCloud :size="28" color="#5e7f49" />
                    <strong>Click to choose cover</strong>
                    <small>Recommended ratio 2:3</small>
                  </template>
                  <input type="file" accept="image/jpeg,image/png,image/webp" hidden @change="onCoverChange" />
                </label>
              </div>

              <div>
                <label class="bw-upload-label">eBook PDF (optional, max 50 MB)</label>
                <label class="bw-dropzone">
                  <UploadCloud :size="28" color="#40899b" />
                  <strong>{{ pdfFile ? pdfFile.name : 'Click to upload PDF' }}</strong>
                  <small>Stored privately. Readers view inside our secure online reader.</small>
                  <input type="file" accept="application/pdf" hidden @change="onPdfChange" />
                </label>

                <div style="margin-top: 14px">
                  <BwInput v-model="form.samplePages" type="number" :min="0" :max="30" label="Free preview sample pages" />
                </div>
              </div>
            </div>

            <hr class="bw-divider" style="margin: 24px 0 18px" />
            <h3 class="bw-serif" style="font-size: 20px; margin-bottom: 6px">Physical Bookstore Links (optional)</h3>
            <p class="bw-muted" style="font-size: 13.5px; margin: 0 0 14px">
              Link Amazon, Flipkart, or other websites where readers can order a paperback or hardcover.
            </p>
            <div v-for="(link, idx) in form.physicalLinks" :key="idx" class="bw-link-row">
              <BwSelect v-model="link.store" :options="storeOptions" size="md" />
              <BwInput v-model="link.label" placeholder="Label (e.g. Amazon India)" />
              <BwInput v-model="link.url" placeholder="https://..." />
              <BwButton variant="danger" size="md" @click="removePhysicalLink(idx)">
                <Trash2 :size="15" />
              </BwButton>
            </div>
            <BwButton variant="neutral" size="sm" @click="addPhysicalLink">
              <Plus :size="15" /> Add Bookstore Link
            </BwButton>
          </div>

          <!-- Step 3 -->
          <div v-show="step === 2" class="bw-form">
            <div>
              <label class="bw-upload-label">Pricing Model</label>
              <div class="bw-seg-group">
                <button type="button" :class="{ 'is-active': form.isFree }" @click="form.isFree = true">Free to Read</button>
                <button type="button" :class="{ 'is-active': !form.isFree }" @click="form.isFree = false">Paid Digital Edition</button>
              </div>
            </div>

            <div v-if="!form.isFree" style="max-width: 280px">
              <BwInput v-model="form.priceINR" type="number" :min="10" :max="50000" label="Digital Edition Price (INR ₹)" />
              <p class="bw-royalty-hint">
                Estimated author royalty at default 70% share: <strong>₹{{ estimatedRoyalty }}</strong> per sale
                (exact rate confirmed upon editorial approval; USD/EUR/GBP auto-calculated).
              </p>
            </div>

            <div class="bw-ready-banner">
              <CheckCircle2 :size="18" />
              <div>
                <strong>Ready to publish</strong>
                <p>Once submitted, our editorial team reviews formatting and metadata, typically within 2–3 business days. Track status and monthly royalties anytime inside Author Studio.</p>
              </div>
            </div>
          </div>

          <div class="bw-wiz-actions">
            <BwButton v-if="step > 0" variant="neutral" @click="step -= 1">Back</BwButton>
            <div style="flex: 1" />
            <BwButton v-if="step < 2" variant="primary" size="lg" @click="nextStep">Continue</BwButton>
            <template v-else>
              <BwButton variant="neutral" size="lg" :loading="submitting" @click="save(false)">Save Draft</BwButton>
              <BwButton variant="primary" size="lg" :loading="submitting" @click="save(true)">Submit for Review</BwButton>
            </template>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { CheckCircle2, Plus, Trash2, UploadCloud } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { apiRequest } from '@/api/client'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'
import BwInput from '@/components/ui/BwInput.vue'
import BwSelect from '@/components/ui/BwSelect.vue'
import BwButton from '@/components/ui/BwButton.vue'

const router = useRouter()
const auth = useAuthStore()
const appStore = useAppStore()

const step = ref(0)
const submitting = ref(false)
const coverFile = ref<File | null>(null)
const coverPreview = ref('')
const pdfFile = ref<File | null>(null)

const stepLabels = ['Book Details', 'Cover, PDF & Links', 'Pricing & Submit']

const FALLBACK_GENRES = [
  'Fiction',
  'Literary',
  'Non-fiction',
  'Poetry',
  'Personal Growth',
  'Memoir',
  'Biography',
  'Academic',
  'Self-Help',
  'Romance',
  'Thriller',
  'Mystery',
  'Fantasy',
  'Sci-Fi',
  'History',
  'Philosophy',
  'Spirituality',
  'Essays',
  'Children',
  'Young Adult',
  'Business',
  'Other',
]

const genreOptions = computed(() => {
  const seen = new Map<string, string>()
  for (const g of FALLBACK_GENRES) seen.set(g.toLowerCase(), g)
  for (const g of appStore.config?.genres || []) {
    const clean = String(g || '').trim()
    if (clean && !seen.has(clean.toLowerCase())) seen.set(clean.toLowerCase(), clean)
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b)).map((g) => ({ label: g, value: g }))
})

const languageOptions = [
  { label: 'English', value: 'en' },
  { label: 'Hindi', value: 'hi' },
]

const storeOptions = [
  { label: 'Amazon', value: 'amazon' },
  { label: 'Flipkart', value: 'flipkart' },
  { label: 'Barnes & Noble', value: 'barnes_noble' },
  { label: 'Notion Press', value: 'notion_press' },
  { label: 'Other', value: 'other' },
]

const form = reactive({
  title: '',
  subtitle: '',
  genres: [] as string[],
  language: 'en',
  isbn: '',
  description: '',
  samplePages: 8,
  isFree: true,
  priceINR: 199,
  physicalLinks: [] as Array<{ store: string; label: string; url: string }>,
})

const estimatedRoyalty = computed(() => {
  if (form.isFree) return 0
  return Math.round(Number(form.priceINR || 0) * 0.7)
})

function onCoverChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    ElMessage.error('Cover must be JPG, PNG, or WebP.')
    return
  }
  if (coverPreview.value) URL.revokeObjectURL(coverPreview.value)
  coverFile.value = file
  coverPreview.value = URL.createObjectURL(file)
}

function onPdfChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (file.type !== 'application/pdf') {
    ElMessage.error('eBook must be a PDF file.')
    return
  }
  pdfFile.value = file
}

function addPhysicalLink() {
  form.physicalLinks.push({ store: 'amazon', label: 'Amazon India', url: '' })
}

function removePhysicalLink(index: number) {
  form.physicalLinks.splice(index, 1)
}

function nextStep() {
  if (step.value === 0) {
    if (form.title.trim().length < 2 || form.genres.length === 0 || form.description.trim().length < 20) {
      ElMessage.warning('Please enter a book title, select at least one genre, and write a synopsis of at least 20 characters.')
      return
    }
  }
  if (step.value === 1 && !coverFile.value) {
    ElMessage.warning('Please upload a book cover image.')
    return
  }
  step.value = Math.min(2, step.value + 1)
}

async function ensureAuthorProfile() {
  if (auth.isAuthor) return
  await apiRequest('/author/activate', {
    method: 'POST',
    body: JSON.stringify({
      penName: auth.user?.name || 'Author',
      designation: 'Author',
      bio: '',
    }),
  })
  await auth.fetchMe()
}

async function save(submitNow: boolean) {
  if (form.genres.length === 0) {
    ElMessage.warning('Please select at least one genre.')
    step.value = 0
    return
  }
  if (!coverFile.value) {
    ElMessage.warning('Cover image is required.')
    step.value = 1
    return
  }

  submitting.value = true
  try {
    await ensureAuthorProfile()
    const fd = new FormData()
    fd.append('title', form.title.trim())
    fd.append('subtitle', form.subtitle.trim())
    fd.append('genres', JSON.stringify(form.genres))
    fd.append('language', form.language)
    fd.append('isbn', form.isbn.trim())
    fd.append('description', form.description.trim())
    fd.append('samplePages', String(form.samplePages))
    fd.append('isFree', String(form.isFree))
    fd.append('priceINR', String(form.isFree ? 0 : form.priceINR))
    fd.append('submitNow', String(submitNow))
    fd.append(
      'physicalLinks',
      JSON.stringify(form.physicalLinks.filter((l) => l.label.trim() && l.url.trim()))
    )
    fd.append('coverImage', coverFile.value)
    if (pdfFile.value) fd.append('ebookPdf', pdfFile.value)

    const res = await apiRequest<{ message: string }>('/author/books', {
      method: 'POST',
      body: fd,
    })
    ElMessage.success(res.message)
    router.replace('/author')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Unable to save book submission.')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped lang="scss">
.bw-stepper {
  list-style: none;
  margin: 0 0 28px;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;

  li {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 16px;
    border-radius: var(--bw-radius);
    border: 1px solid var(--bw-border);
    background: #fff;
    color: var(--bw-muted);
    font-size: 13.5px;
    font-weight: 600;
    transition: all 160ms ease;

    &.is-active {
      border-color: var(--bw-primary);
      background: var(--bw-primary-soft);
      color: var(--bw-primary-hover);
      .bw-stepper__num { background: var(--bw-primary); color: #fff; }
    }

    &.is-done {
      border-color: rgba(47, 125, 82, 0.35);
      color: var(--bw-success);
      .bw-stepper__num { background: var(--bw-success); color: #fff; }
    }
  }
}

.bw-stepper__num {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--bw-surface-muted);
  display: grid;
  place-items: center;
  font-size: 12px;
  flex-shrink: 0;
}

.bw-wiz-card {
  padding: 30px 32px;
}

.bw-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.bw-wiz-grid,
.bw-upload-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.bw-upload-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: var(--bw-ink);
  margin-bottom: 8px;
}

.bw-dropzone {
  min-height: 224px;
  border: 1.5px dashed var(--bw-border-strong);
  border-radius: var(--bw-radius);
  background: var(--bw-cream-subtle);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 20px;
  text-align: center;
  font-size: 13.5px;
  color: var(--bw-muted);
  cursor: pointer;
  transition: border-color 150ms ease, background 150ms ease;

  &:hover {
    border-color: var(--bw-primary);
    background: var(--bw-primary-soft);
  }
}

.bw-cover-preview {
  max-height: 210px;
  border-radius: 5px;
  box-shadow: var(--bw-shadow-sm);
}

.bw-link-row {
  display: grid;
  grid-template-columns: 150px 1fr 1.4fr auto;
  gap: 8px;
  margin-bottom: 10px;
  align-items: center;
}

.bw-seg-group {
  display: inline-flex;
  padding: 4px;
  border-radius: var(--bw-radius-sm);
  background: var(--bw-surface-muted);
  border: 1px solid var(--bw-border);
  gap: 4px;

  button {
    padding: 8px 18px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--bw-muted);
    font-size: 13.5px;
    font-weight: 600;
    cursor: pointer;
    transition: all 140ms ease;

    &.is-active {
      background: #fff;
      color: var(--bw-primary);
      box-shadow: var(--bw-shadow-xs);
    }
  }
}

.bw-royalty-hint {
  margin: 10px 0 0;
  font-size: 13px;
  color: var(--bw-primary);
  line-height: 1.5;
  width: min(520px, 82vw);
}

.bw-ready-banner {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px 20px;
  border-radius: var(--bw-radius);
  background: var(--bw-success-soft);
  border: 1px solid rgba(47, 125, 82, 0.24);
  color: var(--bw-ink);

  svg { color: var(--bw-success); flex-shrink: 0; margin-top: 2px; }
  strong { display: block; font-size: 14px; }
  p { margin: 4px 0 0; font-size: 13.5px; color: var(--bw-muted); line-height: 1.55; }
}

.bw-wiz-actions {
  margin-top: 28px;
  padding-top: 20px;
  border-top: 1px solid var(--bw-border);
  display: flex;
  align-items: center;
  gap: 10px;
}

@media (max-width: 720px) {
  .bw-stepper,
  .bw-wiz-grid,
  .bw-upload-grid,
  .bw-link-row {
    grid-template-columns: 1fr;
  }
  .bw-wiz-card { padding: 22px 18px; }
}
</style>

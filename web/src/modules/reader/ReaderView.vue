<template>
  <div class="bw-reader" :class="`theme-${theme}`" @contextmenu.prevent>
    <header class="bw-reader__bar">
      <div class="bw-reader__left">
        <button type="button" class="bw-rbtn" aria-label="Back to book" @click="router.push(bookMeta ? `/books/${bookMeta.slug}` : '/library')">
          <ArrowLeft :size="18" />
        </button>
        <div class="bw-reader__titles">
          <strong>{{ bookMeta?.title || 'Reader' }}</strong>
          <span>{{ isSampleMode ? 'Sample Preview' : bookMeta?.author }}</span>
        </div>
      </div>

      <div class="bw-reader__center">
        <button type="button" class="bw-rbtn" :disabled="currentPage <= 1" aria-label="Previous page" @click="goPage(currentPage - 1)">
          <ChevronLeft :size="18" />
        </button>
        <span class="bw-reader__page-ind bw-tabular">
          {{ currentPage }} / {{ totalPages || '—' }}
        </span>
        <button type="button" class="bw-rbtn" :disabled="currentPage >= totalPages" aria-label="Next page" @click="goPage(currentPage + 1)">
          <ChevronRight :size="18" />
        </button>
      </div>

      <div class="bw-reader__right">
        <button type="button" class="bw-rbtn" aria-label="Zoom out" @click="scale = Math.max(0.7, Number((scale - 0.15).toFixed(2)))">
          <ZoomOut :size="17" />
        </button>
        <button type="button" class="bw-rbtn" aria-label="Zoom in" @click="scale = Math.min(2.2, Number((scale + 0.15).toFixed(2)))">
          <ZoomIn :size="17" />
        </button>
        <button type="button" class="bw-rbtn" aria-label="Toggle theme" @click="theme = theme === 'dark' ? 'light' : theme === 'light' ? 'sepia' : 'dark'">
          <Moon v-if="theme === 'light'" :size="17" />
          <Sun v-else :size="17" />
        </button>
        <button type="button" class="bw-rbtn" aria-label="Bookmarks" @click="bookmarkDrawer = true">
          <Bookmark :size="17" />
        </button>
      </div>
    </header>

    <div class="bw-reader__stage">
      <div v-if="loading" class="bw-reader-skel" />

      <div v-else-if="error" class="bw-reader-error">
        <h2 class="bw-serif">{{ error }}</h2>
        <div style="display: flex; gap: 12px; flex-wrap: wrap; justify-content: center">
          <BwButton v-if="bookMeta" :to="`/checkout/${bookMeta.slug}`" variant="primary">Unlock Full Edition</BwButton>
          <BwButton to="/books" variant="neutral">Back to Books</BwButton>
        </div>
      </div>

      <div v-else class="bw-reader__page-wrap">
        <canvas ref="canvasRef" class="bw-reader__canvas" />
        <div v-if="watermark" class="bw-reader__watermark">{{ watermark }}</div>
      </div>
    </div>

    <Transition name="bw-fade">
      <div v-if="bookmarkDrawer" class="bw-bm-backdrop" @mousedown.self="bookmarkDrawer = false">
        <aside class="bw-bm-drawer">
          <div class="bw-bm-drawer__head">
            <h3 class="bw-serif">Bookmarks</h3>
            <button type="button" class="bw-rbtn" @click="bookmarkDrawer = false"><X :size="18" /></button>
          </div>
          <div class="bw-bm-drawer__body">
            <BwButton variant="primary" block style="margin-bottom: 16px" @click="addBookmark">
              Bookmark Page {{ currentPage }}
            </BwButton>
            <div v-if="bookmarks.length" style="display: flex; flex-direction: column; gap: 8px">
              <button
                v-for="bm in bookmarks"
                :key="bm.id"
                type="button"
                class="bw-bm-row"
                @click="() => { goPage(bm.page); bookmarkDrawer = false }"
              >
                <span>{{ bm.label }}</span>
                <small class="bw-tabular">p. {{ bm.page }}</small>
              </button>
            </div>
            <p v-else class="bw-muted" style="text-align: center; font-size: 13.5px; margin-top: 20px">No bookmarks saved yet.</p>
          </div>
        </aside>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Moon,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import * as pdfjsLib from 'pdfjs-dist'
import { apiRequest } from '@/api/client'
import { useAuthStore } from '@/stores/auth'
import BwButton from '@/components/ui/BwButton.vue'

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const loading = ref(true)
const error = ref('')
const canvasRef = ref<HTMLCanvasElement | null>(null)
const theme = ref<'light' | 'sepia' | 'dark'>('light')
const scale = ref(1.2)
const currentPage = ref(1)
const totalPages = ref(0)
const bookmarkDrawer = ref(false)
const bookmarks = ref<Array<{ id: string; page: number; label: string }>>([])
const watermark = ref('')
const bookMeta = ref<{ id: string; title: string; slug: string; author: string } | null>(null)
const isSampleMode = computed(() => route.query.mode === 'sample')

let pdfDoc: pdfjsLib.PDFDocumentProxy | null = null
let renderTask: pdfjsLib.RenderTask | null = null
let saveTimer: number | undefined

async function renderPage(pageNum: number) {
  if (!pdfDoc || !canvasRef.value) return
  if (renderTask) {
    renderTask.cancel()
    renderTask = null
  }

  const page = await pdfDoc.getPage(pageNum)
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const viewport = page.getViewport({ scale: scale.value })
  const canvas = canvasRef.value
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  canvas.width = Math.floor(viewport.width * dpr)
  canvas.height = Math.floor(viewport.height * dpr)
  canvas.style.width = `${Math.floor(viewport.width)}px`
  canvas.style.height = `${Math.floor(viewport.height)}px`
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  renderTask = page.render({ canvasContext: ctx, viewport })
  try {
    await renderTask.promise
  } catch (err: any) {
    if (err?.name !== 'RenderingCancelledException') console.error(err)
  }
}

function scheduleProgressSave() {
  if (!auth.isAuthenticated || !bookMeta.value || isSampleMode.value || !totalPages.value) return
  window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => {
    apiRequest(`/reader/${bookMeta.value!.id}/progress`, {
      method: 'PUT',
      body: JSON.stringify({ lastPage: currentPage.value, totalPages: totalPages.value }),
    }).catch(() => {})
  }, 600)
}

function goPage(next: number) {
  if (!totalPages.value) return
  currentPage.value = Math.min(totalPages.value, Math.max(1, next))
}

async function addBookmark() {
  if (!auth.isAuthenticated || !bookMeta.value) {
    ElMessage.info('Sign in to save bookmarks.')
    return
  }
  const res = await apiRequest<{ data: Array<{ id: string; page: number; label: string }> }>(
    `/reader/${bookMeta.value.id}/bookmarks`,
    {
      method: 'POST',
      body: JSON.stringify({ page: currentPage.value, label: `Page ${currentPage.value}` }),
    }
  )
  bookmarks.value = res.data
  ElMessage.success(`Bookmarked page ${currentPage.value}`)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'ArrowRight' || e.key === 'PageDown') goPage(currentPage.value + 1)
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') goPage(currentPage.value - 1)
}

watch([currentPage, scale], () => {
  renderPage(currentPage.value)
  scheduleProgressSave()
})

onMounted(async () => {
  window.addEventListener('keydown', onKeydown)
  try {
    const slug = String(route.params.slug)
    const meta = await apiRequest<{
      data: {
        book: { id: string; title: string; slug: string; author: string }
        access: { canReadFull: boolean; canReadSample: boolean; watermarkText: string }
        progress: { lastPage: number; bookmarks: Array<{ id: string; page: number; label: string }> }
      }
    }>(`/reader/${encodeURIComponent(slug)}/meta`)

    bookMeta.value = meta.data.book
    watermark.value = meta.data.access.watermarkText
    bookmarks.value = meta.data.progress.bookmarks || []

    const useSample = isSampleMode.value || !meta.data.access.canReadFull
    if (useSample && !meta.data.access.canReadSample) {
      error.value = 'Purchase this book to read the full digital edition.'
      loading.value = false
      return
    }

    const streamUrl = useSample
      ? `/api/reader/${meta.data.book.id}/sample`
      : `/api/reader/${meta.data.book.id}/stream`

    const loadingTask = pdfjsLib.getDocument({ url: streamUrl, withCredentials: true })
    pdfDoc = await loadingTask.promise
    totalPages.value = pdfDoc.numPages

    const startPage = !useSample ? Math.min(totalPages.value, Math.max(1, meta.data.progress.lastPage || 1)) : 1
    currentPage.value = startPage
    loading.value = false
    setTimeout(() => renderPage(startPage), 20)
  } catch (err: any) {
    error.value = err?.message || 'Unable to open book.'
    loading.value = false
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  window.clearTimeout(saveTimer)
  pdfDoc?.destroy()
})
</script>

<style scoped lang="scss">
.bw-reader {
  width: 100%;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #eceee9;
  color: #263329;
  user-select: none;

  &.theme-sepia { background: #efe3cb; }
  &.theme-dark { background: #1c221e; color: #eef0eb; }
}

.bw-reader__bar {
  position: sticky;
  top: 0;
  z-index: 20;
  height: 60px;
  padding: 0 18px;
  background: #fff;
  border-bottom: 1px solid var(--bw-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.bw-reader.theme-dark .bw-reader__bar {
  background: #252d27;
  border-color: #364139;
  color: #eef0eb;
}

.bw-reader__left,
.bw-reader__center,
.bw-reader__right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bw-reader__titles {
  display: flex;
  flex-direction: column;
  line-height: 1.2;

  strong {
    font-size: 14px;
    max-width: 240px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span { font-size: 11.5px; color: var(--bw-muted); }
}

.bw-rbtn {
  width: 34px;
  height: 34px;
  border-radius: 7px;
  border: 1px solid transparent;
  background: transparent;
  color: inherit;
  display: grid;
  place-items: center;
  cursor: pointer;

  &:hover:not(:disabled) { background: rgba(94, 127, 73, 0.14); }
  &:disabled { opacity: 0.35; cursor: not-allowed; }
}

.bw-reader__page-ind {
  font-size: 13.5px;
  font-weight: 600;
  min-width: 68px;
  text-align: center;
}

.bw-reader__stage {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 28px 16px 48px;
  overflow: auto;
}

.bw-reader-skel {
  width: min(680px, 100%);
  height: 72vh;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.6);
}

.bw-reader-error {
  padding: 56px 28px;
  max-width: 480px;
  text-align: center;
  background: #fff;
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius-lg);
  color: var(--bw-ink);

  h2 { font-size: 24px; margin-bottom: 20px; }
}

.bw-reader__page-wrap {
  position: relative;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.16);
  background: #fff;
}

.bw-reader.theme-sepia .bw-reader__canvas { filter: sepia(0.28) contrast(0.97); }
.bw-reader.theme-dark .bw-reader__canvas { filter: invert(0.88) hue-rotate(180deg); }

.bw-reader__watermark {
  position: absolute;
  bottom: 10px;
  right: 14px;
  font-size: 10px;
  letter-spacing: 0.06em;
  color: rgba(38, 51, 41, 0.28);
  pointer-events: none;
}

.bw-bm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 90;
  background: rgba(24, 34, 27, 0.44);
  display: flex;
  justify-content: flex-end;
}

.bw-bm-drawer {
  width: 300px;
  height: 100vh;
  background: #fff;
  color: var(--bw-ink);
  box-shadow: var(--bw-shadow-lg);
  display: flex;
  flex-direction: column;
}

.bw-bm-drawer__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--bw-border);
  h3 { font-size: 22px; }
}

.bw-bm-drawer__body {
  padding: 16px 20px;
  overflow-y: auto;
}

.bw-bm-row {
  width: 100%;
  display: flex;
  justify-content: space-between;
  padding: 10px 12px;
  border: 1px solid var(--bw-border);
  border-radius: 8px;
  background: #fff;
  color: var(--bw-ink);
  cursor: pointer;

  &:hover { border-color: var(--bw-primary); background: var(--bw-primary-soft); }
}

@media (max-width: 640px) {
  .bw-reader__titles { display: none; }
}
</style>

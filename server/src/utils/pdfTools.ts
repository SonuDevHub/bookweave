import fsp from 'node:fs/promises'
import { PDFDocument } from 'pdf-lib'

export interface PdfInspectionResult {
  pageCount: number
  sampleBuffer: Buffer | null
  samplePageCount: number
}

/**
 * Inspects a PDF file on disk and optionally slices the first `previewPages`
 * into a standalone preview PDF buffer so the full paid eBook is NEVER exposed.
 */
export async function inspectAndSlicePdf(
  filePath: string,
  previewPages: number
): Promise<PdfInspectionResult> {
  const raw = await fsp.readFile(filePath)
  const doc = await PDFDocument.load(raw, { ignoreEncryption: true })
  const pageCount = doc.getPageCount()

  const clampedPreview = Math.min(Math.max(0, Math.floor(previewPages)), pageCount, 30)
  if (clampedPreview <= 0 || pageCount <= 0) {
    return { pageCount, sampleBuffer: null, samplePageCount: 0 }
  }

  const previewDoc = await PDFDocument.create()
  const indices = Array.from({ length: clampedPreview }, (_, i) => i)
  const copiedPages = await previewDoc.copyPages(doc, indices)
  for (const page of copiedPages) {
    previewDoc.addPage(page)
  }
  const bytes = await previewDoc.save()
  return {
    pageCount,
    sampleBuffer: Buffer.from(bytes),
    samplePageCount: clampedPreview,
  }
}

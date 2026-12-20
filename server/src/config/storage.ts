import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { Readable } from 'node:stream'
import { getEnv } from './env.js'
import {
  cloudinary,
  deleteCloudinaryAsset,
  ensureCloudinaryConfigured,
  isCloudinaryConfigured,
} from './cloudinary.js'
import { CLOUDINARY_FOLDERS } from '../constants/index.js'

export interface StoredPdfMeta {
  storageProvider: 'local_private' | 'cloudinary_private'
  key: string
  sizeBytes: number
  originalName: string
}

function safeResolveLocal(subDir: string, fileKey: string): string {
  const base = path.resolve(getEnv().resolvedPrivateStorageDir, subDir)
  const resolved = path.resolve(base, path.basename(fileKey))
  if (!resolved.startsWith(base + path.sep) && resolved !== base) {
    throw new Error('Invalid storage key path traversal attempt')
  }
  return resolved
}

export async function storePrivatePdf(
  sourceFilePath: string,
  originalName: string,
  sizeBytes: number,
  bucket: 'ebooks' | 'samples'
): Promise<StoredPdfMeta> {
  const env = getEnv()
  const uniqueId = `${Date.now()}-${crypto.randomUUID()}.pdf`

  if (env.PDF_STORAGE_PROVIDER === 'cloudinary_private') {
    if (!isCloudinaryConfigured()) {
      throw new Error('Cloudinary is not configured for private PDF storage. Please check CLOUDINARY_* environment variables.')
    }
    ensureCloudinaryConfigured()
    const folder =
      bucket === 'ebooks' ? CLOUDINARY_FOLDERS.PRIVATE_EBOOKS : CLOUDINARY_FOLDERS.SAMPLES
    const fileBuffer = await fsp.readFile(sourceFilePath)
    const result = await new Promise<{ public_id: string }>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'raw',
          type: 'private',
          public_id: uniqueId.replace(/\.pdf$/i, ''),
          format: 'pdf',
        },
        (err, res) => {
          if (err) return reject(err)
          if (!res?.public_id) return reject(new Error('Cloudinary PDF upload failed'))
          resolve({ public_id: res.public_id })
        }
      )
      Readable.from(fileBuffer).pipe(uploadStream)
    })

    return {
      storageProvider: 'cloudinary_private',
      key: result.public_id,
      sizeBytes,
      originalName: path.basename(originalName),
    }
  }

  const destPath = safeResolveLocal(bucket, uniqueId)
  await fsp.mkdir(path.dirname(destPath), { recursive: true })
  await fsp.copyFile(sourceFilePath, destPath)

  return {
    storageProvider: 'local_private',
    key: uniqueId,
    sizeBytes,
    originalName: path.basename(originalName),
  }
}

export async function storePrivatePdfBuffer(
  buffer: Buffer,
  originalName: string,
  bucket: 'ebooks' | 'samples'
): Promise<StoredPdfMeta> {
  const tmpDir = path.resolve(getEnv().resolvedPrivateStorageDir, 'tmp')
  await fsp.mkdir(tmpDir, { recursive: true })
  const tmpFile = path.join(tmpDir, `${crypto.randomUUID()}.pdf`)
  try {
    await fsp.writeFile(tmpFile, buffer)
    return await storePrivatePdf(tmpFile, originalName, buffer.byteLength, bucket)
  } finally {
    await fsp.unlink(tmpFile).catch(() => {})
  }
}

export async function deleteStoredPdf(
  meta: { storageProvider?: string; key?: string } | null | undefined,
  bucket: 'ebooks' | 'samples'
): Promise<void> {
  if (!meta?.key) return

  if (meta.storageProvider === 'cloudinary_private') {
    await deleteCloudinaryAsset(meta.key, 'raw', 'private')
    return
  }

  const target = safeResolveLocal(bucket, meta.key)
  await fsp.unlink(target).catch(() => {})
}

export async function getLocalPdfStat(key: string, bucket: 'ebooks' | 'samples') {
  const fullPath = safeResolveLocal(bucket, key)
  const stat = await fsp.stat(fullPath)
  return { fullPath, size: stat.size }
}

export function createLocalPdfStream(
  fullPath: string,
  options?: { start?: number; end?: number }
): fs.ReadStream {
  return fs.createReadStream(fullPath, options)
}

export function getSignedCloudinaryPdfUrl(publicId: string): string {
  ensureCloudinaryConfigured()
  return cloudinary.utils.private_download_url(publicId, 'pdf', {
    resource_type: 'raw',
    type: 'private',
    expires_at: Math.floor(Date.now() / 1000) + 120,
  })
}

import { Book } from '../models/Book.js'
import { RevenueEntry } from '../models/RevenueEntry.js'

function isNamespaceNotFound(err: unknown): boolean {
  const mongoErr = err as { codeName?: string; code?: number }
  return mongoErr?.codeName === 'NamespaceNotFound' || mongoErr?.code === 26
}

/**
 * Ensures critical MongoDB indexes match the current schema on existing deployments.
 * Strictly idempotent & non-destructive (never deletes documents).
 */
export async function ensureCriticalIndexes(): Promise<void> {
  // 1. Book text index must NOT use `language` as MongoDB's `language_override`,
  //    otherwise creating books with codes like `hi` throws "language override unsupported: hi".
  try {
    const bookIndexes = await Book.collection.indexes()
    const legacyTextIdx = bookIndexes.find(
      (idx) =>
        idx.name &&
        idx.key &&
        (idx.key as Record<string, unknown>)._fts === 'text' &&
        (idx as { language_override?: string }).language_override !== 'textSearchLanguage'
    )
    if (legacyTextIdx?.name) {
      await Book.collection.dropIndex(legacyTextIdx.name)
      await Book.createIndexes()
      console.log(`[DB] Migrated Book text index "${legacyTextIdx.name}" (language_override="textSearchLanguage").`)
    }
  } catch (err) {
    if (!isNamespaceNotFound(err)) {
      console.error('[DB] Failed to verify Book text index:', (err as Error).message)
    }
  }

  // 2. RevenueEntry unique orderId index must use partialFilterExpression ({ $type: 'objectId' })
  //    instead of sparse: true, because MongoDB sparse unique indexes still collide on `orderId: null`.
  try {
    const revIndexes = await RevenueEntry.collection.indexes()
    const legacyOrderIdx = revIndexes.find(
      (idx) =>
        idx.name &&
        idx.key &&
        (idx.key as Record<string, unknown>).orderId === 1 &&
        Boolean(idx.unique) &&
        !(idx as { partialFilterExpression?: unknown }).partialFilterExpression
    )
    if (legacyOrderIdx?.name) {
      await RevenueEntry.collection.dropIndex(legacyOrderIdx.name)
      // Remove explicit null values on existing manual revenue rows cleanly before recreating index
      await RevenueEntry.collection.updateMany({ orderId: null }, { $unset: { orderId: '' } })
      await RevenueEntry.createIndexes()
      console.log(`[DB] Migrated RevenueEntry index "${legacyOrderIdx.name}" to partialFilterExpression.`)
    }
  } catch (err) {
    if (!isNamespaceNotFound(err)) {
      console.error('[DB] Failed to verify RevenueEntry orderId index:', (err as Error).message)
    }
  }
}

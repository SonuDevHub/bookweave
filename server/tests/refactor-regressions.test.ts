import { describe, it, expect } from 'vitest'
import { parseBoundedNumber, parseGenresInput } from '../src/modules/books/books.service.js'
import { revenueInputSchema } from '../src/modules/admin/revenue/adminRevenue.validator.js'
import { updatePayoutSchema } from '../src/modules/admin/payouts/adminPayouts.validator.js'
import { ADMIN_MODULES, buildFullPermissions } from '../src/models/Role.js'

describe('book & revenue refactor regression tests', () => {
  it('parseBoundedNumber rejects nullish/non-numeric strings and clamps values', () => {
    expect(parseBoundedNumber(null, 5, 0, 50)).toBe(5)
    expect(parseBoundedNumber('null', 5, 0, 50)).toBe(5)
    expect(parseBoundedNumber('undefined', 5, 0, 50)).toBe(5)
    expect(parseBoundedNumber('', 5, 0, 50)).toBe(5)
    expect(parseBoundedNumber('NaN', 5, 0, 50)).toBe(5)
    expect(parseBoundedNumber('99', 5, 0, 50)).toBe(50)
    expect(parseBoundedNumber('-3', 5, 0, 50)).toBe(0)
    expect(parseBoundedNumber('12', 5, 0, 50)).toBe(12)
  })

  it('parseGenresInput handles arrays, JSON strings, CSV, deduplication, and cap', () => {
    expect(parseGenresInput(['Fiction', 'fiction', ' Mystery '])).toEqual(['Fiction', 'Mystery'])
    expect(parseGenresInput('["Poetry","Essay","poetry"]')).toEqual(['Poetry', 'Essay'])
    expect(parseGenresInput('Drama, Thriller, Drama')).toEqual(['Drama', 'Thriller'])
    expect(parseGenresInput(undefined, 'Classic, Sci-Fi')).toEqual(['Classic', 'Sci-Fi'])

    const twelve = Array.from({ length: 12 }, (_, i) => `Genre ${i + 1}`)
    expect(parseGenresInput(twelve)).toHaveLength(10)
  })

  it('revenueInputSchema validates manual revenue payload and omits orderId', () => {
    const valid = revenueInputSchema.parse({
      authorId: '507f1f77bcf86cd799439011',
      bookId: '507f1f77bcf86cd799439012',
      periodMonth: '2026-12',
      unitsSold: '10',
      grossAmountMinor: '299000',
      royaltyRatePercent: '70',
    })
    expect(valid.unitsSold).toBe(10)
    expect(valid.grossAmountMinor).toBe(299000)
    expect(valid.royaltyRatePercent).toBe(70)
    expect(valid.currency).toBe('INR')
    expect('orderId' in valid).toBe(false)

    expect(() =>
      revenueInputSchema.parse({
        authorId: '507f1f77bcf86cd799439011',
        bookId: '507f1f77bcf86cd799439012',
        periodMonth: '2026-13',
        unitsSold: 1,
        grossAmountMinor: 100,
        royaltyRatePercent: 50,
      })
    ).toThrow()
  })

  it('removes admin authors RBAC module and enables payout delete permission & edit schema', () => {
    expect((ADMIN_MODULES as readonly string[]).includes('authors')).toBe(false)
    const full = buildFullPermissions()
    expect(full.payouts).toContain('edit')
    expect(full.payouts).toContain('delete')

    const parsed = updatePayoutSchema.parse({
      periodLabel: 'Dec 2026',
      amountMinor: 150000,
      method: 'upi',
      status: 'processing',
      reference: 'UTR123',
      notes: 'Scheduled',
    })
    expect(parsed.amountMinor).toBe(150000)
    expect(parsed.status).toBe('processing')
  })
})

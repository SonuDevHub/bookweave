import { describe, it, expect } from 'vitest'
import { slugify } from '../src/utils/slugify.js'
import { calculateRoyaltyMinor, convertMinorFromINR } from '../src/utils/money.js'
import { escapeCsvCell, isSafeHttpUrl, verifyOtpHash, hashOtp } from '../src/utils/security.js'
import { pickAvatarColor } from '../src/utils/avatarColor.js'
import { ADMIN_MODULE_META, buildFullPermissions } from '../src/models/Role.js'

describe('core domain utilities', () => {
  it('slugifies book titles cleanly for SEO URLs', () => {
    expect(slugify('The Silent River: A Story!')).toBe('the-silent-river-a-story')
    expect(slugify('   ')).toBe('item')
  })

  it('computes royalties and currency conversions in integer minor units', () => {
    expect(calculateRoyaltyMinor(29900, 70)).toBe(20930)
    expect(calculateRoyaltyMinor(29900, 150)).toBe(29900)
    expect(convertMinorFromINR(10000, 'INR')).toBe(10000)
    expect(convertMinorFromINR(10000, 'USD', { USD: 0.012, EUR: 0.011, GBP: 0.0094 })).toBe(120)
  })

  it('prevents unsafe URLs and CSV formula injection', () => {
    expect(isSafeHttpUrl('https://amazon.in/dp/123')).toBe(true)
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false)
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe(`"'=SUM(A1:A2)"`)
  })

  it('verifies OTP hashes with timing-safe equality', () => {
    const hash = hashOtp('482910')
    expect(verifyOtpHash('482910', hash)).toBe(true)
    expect(verifyOtpHash('000000', hash)).toBe(false)
  })

  it('generates deterministic high-contrast avatar background colors', () => {
    const c1 = pickAvatarColor('ananya@thebookweave.com')
    const c2 = pickAvatarColor('ananya@thebookweave.com')
    expect(c1).toBe(c2)
    expect(c1).toMatch(/^#[0-9a-f]{6}$/i)
  })

  it('builds complete RBAC permission maps covering every module', () => {
    const full = buildFullPermissions()
    expect(Object.keys(full).length).toBe(ADMIN_MODULE_META.length)
    expect(full.roles).toContain('create')
    expect(full.revenue).toContain('export')
  })
})

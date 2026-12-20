import { Otp, type OtpOwnerType, type OtpPurpose } from '../../models/Otp.js'
import { AppError } from '../../utils/AppError.js'
import { generateOtp, hashOtp, verifyOtpHash } from '../../utils/security.js'

const DEFAULT_TTL_MINUTES = 10
const DEFAULT_COOLDOWN_SECONDS = 60
const DEFAULT_MAX_ATTEMPTS = 5

export async function issueOtp(options: {
  ownerType: OtpOwnerType
  ownerId: string | null
  email: string
  purpose: OtpPurpose
  requestIp?: string
  ttlMinutes?: number
  cooldownSeconds?: number
}): Promise<{ otp: string; expiresAt: Date }> {
  const email = options.email.trim().toLowerCase()
  const cooldownMs = (options.cooldownSeconds ?? DEFAULT_COOLDOWN_SECONDS) * 1000
  const ttlMs = (options.ttlMinutes ?? DEFAULT_TTL_MINUTES) * 60 * 1000

  // Prevent rapid-fire OTP spam for the same email & purpose
  const recent = await Otp.findOne({
    email,
    purpose: options.purpose,
    consumedAt: null,
    createdAt: { $gte: new Date(Date.now() - cooldownMs) },
  })
    .select('createdAt')
    .lean()

  if (recent) {
    const waitSec = Math.max(1, Math.ceil((cooldownMs - (Date.now() - new Date(recent.createdAt).getTime())) / 1000))
    throw AppError.tooMany(`Please wait ${waitSec} seconds before requesting another code.`)
  }

  // Invalidate any prior unconsumed OTPs for this email & purpose
  await Otp.updateMany(
    { email, purpose: options.purpose, consumedAt: null },
    { $set: { consumedAt: new Date() } }
  )

  const otp = generateOtp()
  const expiresAt = new Date(Date.now() + ttlMs)

  await Otp.create({
    ownerType: options.ownerType,
    ownerId: options.ownerId,
    email,
    purpose: options.purpose,
    codeHash: hashOtp(otp),
    attempts: 0,
    maxAttempts: DEFAULT_MAX_ATTEMPTS,
    expiresAt,
    consumedAt: null,
    requestIp: (options.requestIp || '').slice(0, 64),
  })

  return { otp, expiresAt }
}

export async function verifyAndConsumeOtp(options: {
  email: string
  purpose: OtpPurpose
  otp: string
}): Promise<{ ownerId: string | null; email: string }> {
  const email = options.email.trim().toLowerCase()
  const record = await Otp.findOne({
    email,
    purpose: options.purpose,
    consumedAt: null,
  }).sort({ createdAt: -1 })

  if (!record) {
    throw AppError.badRequest('OTP is invalid or expired. Request a new code.')
  }

  if (record.expiresAt <= new Date()) {
    record.consumedAt = new Date()
    await record.save()
    throw AppError.badRequest('OTP has expired. Request a new code.')
  }

  if (record.attempts >= record.maxAttempts) {
    record.consumedAt = new Date()
    await record.save()
    throw AppError.tooMany('Too many incorrect attempts. Please request a new code.')
  }

  if (!verifyOtpHash(options.otp, record.codeHash)) {
    record.attempts += 1
    if (record.attempts >= record.maxAttempts) {
      record.consumedAt = new Date()
    }
    await record.save()
    throw AppError.badRequest('Incorrect OTP code.')
  }

  record.consumedAt = new Date()
  await record.save()

  return {
    ownerId: record.ownerId ? record.ownerId.toString() : null,
    email: record.email,
  }
}

export async function invalidateOtp(email: string, purpose: OtpPurpose): Promise<void> {
  await Otp.updateMany(
    { email: email.trim().toLowerCase(), purpose, consumedAt: null },
    { $set: { consumedAt: new Date() } }
  )
}

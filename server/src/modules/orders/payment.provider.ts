import crypto from 'node:crypto'
import { getEnv } from '../../config/env.js'
import type { Currency, OrderPaymentProvider } from '../../constants/index.js'

export interface PaymentIntentResult {
  provider: OrderPaymentProvider
  providerOrderId: string
  clientPayload: Record<string, unknown>
  autoPaid: boolean
  reservedOnly: boolean
}

export interface PaymentProviderAdapter {
  createIntent(input: {
    orderNumber: string
    amountMinor: number
    currency: Currency
    customerEmail: string
  }): Promise<PaymentIntentResult>
  verifyWebhookSignature(rawBody: Buffer, signatureHeader: string): boolean
}

const disabledAdapter: PaymentProviderAdapter = {
  async createIntent() {
    return {
      provider: 'disabled',
      providerOrderId: '',
      clientPayload: {
        mode: 'disabled',
        notice: 'Online payments are launching soon. Your order has been reserved.',
      },
      autoPaid: false,
      reservedOnly: true,
    }
  },
  verifyWebhookSignature() {
    return false
  },
}

const razorpayAdapter: PaymentProviderAdapter = {
  async createIntent(input) {
    const env = getEnv()
    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      return disabledAdapter.createIntent(input)
    }
    // Ready for live Razorpay SDK integration when PAYMENT_MODE=razorpay is enabled
    return {
      provider: 'razorpay',
      providerOrderId: `rzp_stub_${input.orderNumber}`,
      clientPayload: {
        mode: 'razorpay',
        keyId: env.RAZORPAY_KEY_ID,
        amountMinor: input.amountMinor,
        currency: input.currency,
      },
      autoPaid: false,
      reservedOnly: false,
    }
  },
  verifyWebhookSignature(rawBody, signatureHeader) {
    const secret = getEnv().RAZORPAY_WEBHOOK_SECRET
    if (!secret || !signatureHeader) return false
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
    const a = Buffer.from(expected)
    const b = Buffer.from(signatureHeader)
    return a.length === b.length && crypto.timingSafeEqual(a, b)
  },
}

const stripeAdapter: PaymentProviderAdapter = {
  async createIntent(input) {
    const env = getEnv()
    if (!env.STRIPE_SECRET_KEY) {
      return disabledAdapter.createIntent(input)
    }
    // Ready for live Stripe PaymentIntent creation when PAYMENT_MODE=stripe is enabled
    return {
      provider: 'stripe',
      providerOrderId: `pi_stub_${input.orderNumber}`,
      clientPayload: {
        mode: 'stripe',
        amountMinor: input.amountMinor,
        currency: input.currency,
      },
      autoPaid: false,
      reservedOnly: false,
    }
  },
  verifyWebhookSignature(rawBody, signatureHeader) {
    const secret = getEnv().STRIPE_WEBHOOK_SECRET
    if (!secret || !signatureHeader) return false
    const parts = Object.fromEntries(signatureHeader.split(',').map((kv) => kv.split('=')))
    if (!parts.t || !parts.v1) return false
    const signedPayload = `${parts.t}.${rawBody.toString('utf8')}`
    const expected = crypto.createHmac('sha256', secret).update(signedPayload).digest('hex')
    const a = Buffer.from(expected)
    const b = Buffer.from(parts.v1)
    return a.length === b.length && crypto.timingSafeEqual(a, b)
  },
}

export function getPaymentAdapter(mode: 'disabled' | 'razorpay' | 'stripe'): PaymentProviderAdapter {
  if (mode === 'razorpay') return razorpayAdapter
  if (mode === 'stripe') return stripeAdapter
  return disabledAdapter
}

import mongoose, { Schema, type Document } from 'mongoose'

export interface ICounter extends Document {
  key: string
  seq: number
}

const counterSchema = new Schema<ICounter>({
  key: { type: String, required: true, unique: true },
  seq: { type: Number, default: 0 },
})

export const Counter = mongoose.model<ICounter>('Counter', counterSchema)

export async function getNextSequence(prefix: string, name: 'order' | 'invoice' | 'payout'): Promise<string> {
  const year = new Date().getFullYear()
  const key = `${name}:${year}`
  const updated = await Counter.findOneAndUpdate(
    { key },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  )
  const padded = String(updated.seq).padStart(5, '0')
  return `${prefix}-${year}-${padded}`
}

export default Counter

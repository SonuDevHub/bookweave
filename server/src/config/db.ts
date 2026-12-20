import mongoose from 'mongoose'
import { getEnv } from './env.js'

export async function connectDB(): Promise<void> {
  const { MONGODB_URI } = getEnv()

  mongoose.set('strictQuery', true)

  await mongoose.connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
  })

  console.log('[DB] MongoDB connected successfully')
}

export async function disconnectDB(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close()
    console.log('[DB] MongoDB disconnected')
  }
}

export function isDBReady(): boolean {
  return mongoose.connection.readyState === 1
}

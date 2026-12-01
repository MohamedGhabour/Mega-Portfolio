import mongoose from 'mongoose'
import { config } from './config'
import { logger } from './logger'

export async function connectDB(): Promise<void> {
  mongoose.connection.on('connected', () => logger.info('MongoDB connected'))
  mongoose.connection.on('error', (err) => logger.error({ err }, 'MongoDB error'))
  mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'))

  await mongoose.connect(config.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  })
}

export async function disconnectDB(): Promise<void> {
  await mongoose.connection.close()
}

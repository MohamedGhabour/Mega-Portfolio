import 'dotenv/config'
import { createApp } from './server'
import { connectDB } from './db'
import { config } from './config'
import { logger } from './logger'

async function main() {
  await connectDB()

  const app = createApp()

  const server = app.listen(config.PORT, () => {
    logger.info({ port: config.PORT, env: config.NODE_ENV }, 'Server started')
  })

  function shutdown(signal: string) {
    logger.info({ signal }, 'Shutting down gracefully')
    server.close(() => {
      logger.info('HTTP server closed')
      process.exit(0)
    })
    setTimeout(() => process.exit(1), 10_000).unref()
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))
}

main().catch((err) => {
  logger.fatal({ err }, 'Fatal startup error')
  process.exit(1)
})



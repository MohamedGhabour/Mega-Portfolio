import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import { pinoHttp } from 'pino-http'
import { logger } from './logger'
import { corsOrigins } from './config'
import { requestId } from './shared/middleware/request-id'
import { rateLimiter } from './shared/middleware/rate-limiter'
import { errorHandler } from './shared/middleware/error-handler'
import { authRouter } from './modules/auth/auth.router'
import { projectsRouter } from './modules/projects/projects.router'
import { blogRouter } from './modules/blog/blog.router'
import { skillsRouter } from './modules/skills/skills.router'
import { experienceRouter } from './modules/experience/experience.router'
import { servicesRouter } from './modules/services/services.router'
import { contactRouter } from './modules/contact/contact.router'
import { mediaRouter } from './modules/media/media.router'

export function createApp(): express.Application {
  const app = express()

  // Security headers
  app.use(helmet())

  // Trust proxy (required behind Railway/Vercel load balancer)
  app.set('trust proxy', 1)

  // CORS
  app.use(
    cors({
      origin: corsOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
    })
  )

  // Body parsing
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true }))

  // Request correlation ID
  app.use(requestId)

  // Structured HTTP logging
  app.use(pinoHttp({ logger, useLevel: 'info', quietReqLogger: true }))

  // Global rate limit
  app.use(rateLimiter.global)

  // Health check
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() })
  })

  // API v1
  app.use('/api/v1/auth', authRouter)
  app.use('/api/v1/projects', projectsRouter)
  app.use('/api/v1/blog', blogRouter)
  app.use('/api/v1/skills', skillsRouter)
  app.use('/api/v1/experience', experienceRouter)
  app.use('/api/v1/services', servicesRouter)
  app.use('/api/v1/contact', contactRouter)
  app.use('/api/v1/media', mediaRouter)

  // 404
  app.use((_req, res) => {
    res.status(404).json({ error: { code: 'ROUTE_NOT_FOUND', message: 'Route not found' } })
  })

  // Error handler (must be last)
  app.use(errorHandler)

  return app
}

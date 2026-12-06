import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import mongoose from 'mongoose'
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
import { bookingsRouter } from './modules/bookings/bookings.router'
import { settingsRouter } from './modules/settings/settings.router'
import { siteImagesRouter } from './modules/site-images/site-images.router'
import { adminUsersRouter } from './modules/admin-users/admin-users.router'
import { auditRouter } from './modules/audit/audit.router'
import { requireAuth, requireRole } from './shared/middleware/require-auth'

export function createApp(): express.Application {
  const app = express()

  app.use(helmet())
  app.set('trust proxy', 1)

  app.use(
    cors({
      origin: corsOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
    })
  )

  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true }))
  app.use(cookieParser())
  app.use(requestId)
  app.use(pinoHttp({ logger, useLevel: 'info', quietReqLogger: true }))
  app.use(rateLimiter.global)

  // Health check
  app.get('/health', (_req, res) => {
    const dbState = mongoose.connection.readyState
    const dbStatus = dbState === 1 ? 'connected' : 'disconnected'
    const status = dbState === 1 ? 'ok' : 'degraded'
    const code = dbState === 1 ? 200 : 503

    res.status(code).json({
      status,
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      database: dbStatus,
      uptime: Math.floor(process.uptime()),
    })
  })

  // API v1 — public/visitor
  app.use('/api/v1/auth', authRouter)
  app.use('/api/v1/projects', projectsRouter)
  app.use('/api/v1/blog', blogRouter)
  app.use('/api/v1/skills', skillsRouter)
  app.use('/api/v1/experience', experienceRouter)
  app.use('/api/v1/services', servicesRouter)
  app.use('/api/v1/contact', contactRouter)
  app.use('/api/v1/media', mediaRouter)
  app.use('/api/v1/bookings', bookingsRouter)
  app.use('/api/v1/settings', settingsRouter)
  app.use('/api/v1/site-images', siteImagesRouter)

  // API v1 — admin
  app.use('/api/v1/admin/users', requireAuth, requireRole(['super_admin']), adminUsersRouter)
  app.use('/api/v1/admin/audit-log', requireAuth, requireRole(['super_admin']), auditRouter)

  // 404
  app.use((_req, res) => {
    res.status(404).json({ error: { code: 'ROUTE_NOT_FOUND', message: 'Route not found' } })
  })

  app.use(errorHandler)

  return app
}

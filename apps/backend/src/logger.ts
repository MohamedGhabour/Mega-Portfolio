import pino from 'pino'
import { config } from './config'

export const logger =
  config.NODE_ENV === 'development'
    ? pino({
        level: 'info',
        transport: { target: 'pino-pretty', options: { colorize: true, translateTime: 'HH:MM:ss' } },
      })
    : pino({ level: config.NODE_ENV === 'test' ? 'silent' : 'info' })

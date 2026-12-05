import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),

  MONGO_URL: z.string().min(1),

  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  MFA_ENCRYPTION_KEY: z.string().length(64).regex(/^[0-9a-f]+$/i, 'MFA_ENCRYPTION_KEY must be a 64-character hex string (run: openssl rand -hex 32)'),

  R2_ACCOUNT_ID: z.string().default(''),
  R2_ACCESS_KEY_ID: z.string().default(''),
  R2_SECRET_ACCESS_KEY: z.string().default(''),
  R2_BUCKET_NAME: z.string().default('mega-portfolio-media'),
  R2_PUBLIC_URL: z.string().default('https://cdn.mohamed-ghabour.info'),

  CORS_ORIGINS: z.string().default('http://localhost:3000,http://localhost:3001'),

  RESEND_API_KEY: z.string().default(''),
  EMAIL_FROM: z.string().default('hello@mohamed-ghabour.info'),

  GOOGLE_CLIENT_ID: z.string().default(''),

  FRONTEND_URL: z.string().default('http://localhost:3000'),
  ADMIN_URL: z.string().default('http://localhost:3001'),

  GITHUB_USERNAME: z.string().default('MohamedGhabour'),
  GITHUB_TOKEN: z.string().default(''),
})

function loadConfig() {
  const result = envSchema.safeParse(process.env)
  if (!result.success) {
    console.error('Invalid environment variables:')
    console.error(result.error.flatten().fieldErrors)
    process.exit(1)
  }
  return result.data
}

export const config = loadConfig()

export const corsOrigins = config.CORS_ORIGINS.split(',').map((o) => o.trim())





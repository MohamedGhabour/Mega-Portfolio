import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { v4 as uuidv4 } from 'uuid'
import { config } from '../../config'
import { ValidationError } from '../../shared/errors/app-error'
import { logger } from '../../logger'

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
])

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

function getR2Client(): S3Client {
  return new S3Client({
    region: 'auto',
    endpoint: `https://${config.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.R2_ACCESS_KEY_ID,
      secretAccessKey: config.R2_SECRET_ACCESS_KEY,
    },
  })
}

export interface PresignedUploadResult {
  uploadUrl: string
  publicUrl: string
  key: string
  expiresAt: Date
}

export const mediaService = {
  async getPresignedUploadUrl(params: {
    mimeType: string
    fileSize: number
    folder?: string | undefined
  }): Promise<PresignedUploadResult> {
    if (!ALLOWED_MIME_TYPES.has(params.mimeType)) {
      throw new ValidationError(`File type not allowed: ${params.mimeType}`)
    }

    if (params.fileSize > MAX_FILE_SIZE_BYTES) {
      throw new ValidationError('File size exceeds 10 MB limit')
    }

    const ext = params.mimeType.split('/')[1] ?? 'bin'
    const folder = params.folder ?? 'uploads'
    const key = `${folder}/${uuidv4()}.${ext}`

    const client = getR2Client()
    const command = new PutObjectCommand({
      Bucket: config.R2_BUCKET_NAME,
      Key: key,
      ContentType: params.mimeType,
      ContentLength: params.fileSize,
    })

    const expiresIn = 300 // 5 minutes
    const uploadUrl = await getSignedUrl(client, command, { expiresIn })

    return {
      uploadUrl,
      publicUrl: `${config.R2_PUBLIC_URL}/${key}`,
      key,
      expiresAt: new Date(Date.now() + expiresIn * 1000),
    }
  },

  async deleteObject(key: string): Promise<void> {
    const client = getR2Client()
    await client.send(
      new DeleteObjectCommand({ Bucket: config.R2_BUCKET_NAME, Key: key })
    )
  },

  async getFirstBytes(key: string, numBytes = 32): Promise<Buffer | null> {
    if (!config.R2_ACCOUNT_ID || !config.R2_ACCESS_KEY_ID) {
      logger.warn({ key }, 'R2 not configured — skipping server-side byte fetch')
      return null
    }
    try {
      const client = getR2Client()
      const response = await client.send(
        new GetObjectCommand({
          Bucket: config.R2_BUCKET_NAME,
          Key: key,
          Range: `bytes=0-${numBytes - 1}`,
        })
      )
      if (!response.Body) return null
      const chunks: Uint8Array[] = []
      for await (const chunk of response.Body as AsyncIterable<Uint8Array>) {
        chunks.push(chunk)
      }
      return Buffer.concat(chunks)
    } catch (err) {
      logger.warn({ err, key }, 'Server-side byte fetch from R2 failed — falling back to client header')
      return null
    }
  },
}

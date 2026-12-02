export interface MediaAssetEmbed {
  id?: string
  url: string
  alt: string
  mimeType?: string
}

export interface IMediaAsset {
  id: string
  key: string
  filename: string
  mimeType: string
  size: number
  url: string
  uploadedBy: string
  confirmedAt?: string
  deletedAt?: string
  createdAt: string
  updatedAt: string
}

export interface UploadUrlResponse {
  uploadUrl: string
  key: string
  expiresIn: number
}

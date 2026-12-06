// In-browser image preparation: every site image is trimmed/cropped, resized to its slot's spec and
// re-encoded before upload, so what the server stores is exactly what the website shows.

export type Trim = { x: number; y: number; w: number; h: number }
export type Rendered = { blob: Blob; width: number; height: number }

const MAX_BYTES = 2.8 * 1024 * 1024

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not read this image.'))
    img.src = src
  })
}

export function findTrim(img: HTMLImageElement): Trim {
  const c = document.createElement('canvas')
  c.width = img.naturalWidth
  c.height = img.naturalHeight
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0)
  const { data, width: W, height: H } = ctx.getImageData(0, 0, c.width, c.height)
  let minX = W, minY = H, maxX = -1, maxY = -1
  for (let y = 0; y < H; y += 2) {
    for (let x = 0; x < W; x += 2) {
      if (data[(y * W + x) * 4 + 3]! > 16) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) return { x: 0, y: 0, w: W, h: H }
  return { x: minX, y: minY, w: Math.min(W - minX, maxX - minX + 2), h: Math.min(H - minY, maxY - minY + 2) }
}

export function hasTransparency(img: HTMLImageElement): boolean {
  const t = findTrim(img)
  return t.w < img.naturalWidth - 2 || t.h < img.naturalHeight - 2
}

// Draws with `draw` at a shrinking size/quality until the encoded file fits the upload limit
async function encode(
  type: 'image/webp' | 'image/jpeg',
  baseW: number,
  baseH: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  allowShrink = true
): Promise<Rendered> {
  let scale = 1
  let quality = 0.86
  for (;;) {
    const width = Math.max(1, Math.round(baseW * scale))
    const height = Math.max(1, Math.round(baseH * scale))
    const c = document.createElement('canvas')
    c.width = width
    c.height = height
    const ctx = c.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    draw(ctx, width, height)
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, type, quality))
    if (!blob || blob.type !== type) throw new Error('Your browser cannot create this image format. Use Chrome or Edge.')
    if (blob.size <= MAX_BYTES) return { blob, width, height }
    if (quality > 0.6) quality -= 0.1
    else if (allowShrink && scale > 0.3) scale *= 0.85
    else return { blob, width, height }
  }
}

/** Logo: trimmed to its visible edges, at most 200px tall (shown at ~32–48px, so sharp on 4x screens) */
export function renderLogo(img: HTMLImageElement, trim: Trim): Promise<Rendered> {
  const s = Math.min(1, 200 / trim.h, 1200 / trim.w)
  return encode('image/webp', trim.w * s, trim.h * s, (ctx, w, h) => ctx.drawImage(img, trim.x, trim.y, trim.w, trim.h, 0, 0, w, h))
}

/** Tab icon generated from the logo: 512×512, logo centred with breathing room */
export function renderIcon(img: HTMLImageElement, trim: Trim): Promise<Rendered> {
  return encode('image/webp', 512, 512, (ctx, w, h) => {
    const pad = w * 0.08
    const s = Math.min((w - pad * 2) / trim.w, (h - pad * 2) / trim.h)
    const dw = trim.w * s
    const dh = trim.h * s
    ctx.drawImage(img, trim.x, trim.y, trim.w, trim.h, (w - dw) / 2, (h - dh) / 2, dw, dh)
  }, false)
}

/** Share image: exactly 1200×630 JPEG (what Facebook/LinkedIn/WhatsApp/X expect); zoom + focal point */
export function renderShare(img: HTMLImageElement, zoom: number, focusX: number, focusY: number, fill: string): Promise<Rendered> {
  return encode('image/jpeg', 1200, 630, (ctx, w, h) => {
    ctx.fillStyle = fill
    ctx.fillRect(0, 0, w, h)
    const iw = img.naturalWidth
    const ih = img.naturalHeight
    const cover = Math.max(w / iw, h / ih) * zoom
    const dw = iw * cover
    const dh = ih * cover
    const dx = -(dw - w) * (focusX / 100)
    const dy = -(dh - h) * (focusY / 100)
    ctx.drawImage(img, dx, dy, dw, dh)
  }, false)
}

/** Portrait: trimmed cut-out, keep `lengthPct` of the figure from the top, at most 1100px wide */
export const PORTRAIT_RATIO = 1336 / 1072
export function portraitDefaultLength(trim: Trim) {
  return Math.min(100, Math.round(((trim.w * PORTRAIT_RATIO) / trim.h) * 100))
}
export function renderPortrait(img: HTMLImageElement, trim: Trim, lengthPct: number): Promise<Rendered> {
  const ch = Math.max(1, Math.round((trim.h * lengthPct) / 100))
  const s = Math.min(1, 1100 / trim.w)
  return encode('image/webp', trim.w * s, ch * s, (ctx, w, h) => ctx.drawImage(img, trim.x, trim.y, trim.w, ch, 0, 0, w, h))
}

export const formatBytes = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`)

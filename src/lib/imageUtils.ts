import type { ImageMeta } from '../types/models'
import { uid } from './geometry'

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Gagal membaca gambar'))
    img.src = url
  })
}

function makeThumb(src: CanvasImageSource, width: number, height: number): string {
  const max = 320
  const scale = Math.min(1, max / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.82)
}

export interface ReadImageResult {
  meta: ImageMeta
  blob: Blob
}

export async function readImageFile(file: File): Promise<ReadImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error(`"${file.name}" bukan file gambar`)
  }

  const id = uid('img-')
  let width = 0
  let height = 0
  let thumb = ''

  try {
    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
      width = bitmap.width
      height = bitmap.height
      thumb = makeThumb(bitmap, width, height)
      bitmap.close()
    } else {
      throw new Error('bitmap-unsupported')
    }
  } catch {
    const url = URL.createObjectURL(file)
    try {
      const img = await loadImageElement(url)
      width = img.naturalWidth
      height = img.naturalHeight
      thumb = makeThumb(img, width, height)
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  if (!width || !height) {
    throw new Error(`Ukuran gambar "${file.name}" tidak terbaca`)
  }

  return {
    meta: {
      id,
      name: file.name,
      width,
      height,
      thumb,
      createdAt: Date.now()
    },
    blob: file
  }
}

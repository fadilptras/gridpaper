import type { Frame } from '../types/models'
import { normalizeImageRotation } from './geometry'

export const EXPORT_DPI = 300
const PX_PER_MM = EXPORT_DPI / 25.4

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Gagal membaca gambar'))
    img.src = url
  })
}

export function drawFrameToCanvas(frame: Frame, img: HTMLImageElement): HTMLCanvasElement {
  const width = Math.max(1, Math.round(frame.wMm * PX_PER_MM))
  const height = Math.max(1, Math.round(frame.hMm * PX_PER_MM))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)

  const imageWidth = img.naturalWidth || img.width
  const imageHeight = img.naturalHeight || img.height
  if (!imageWidth || !imageHeight) return canvas

  const rotation = normalizeImageRotation(frame.imageRotation)
  const quarterTurn = rotation === 90 || rotation === 270
  const elementW = quarterTurn ? frame.hMm : frame.wMm
  const elementH = quarterTurn ? frame.wMm : frame.hMm

  const fitScale =
    frame.fit === 'cover'
      ? Math.max(elementW / imageWidth, elementH / imageHeight)
      : Math.min(elementW / imageWidth, elementH / imageHeight)
  const drawW = imageWidth * fitScale
  const drawH = imageHeight * fitScale
  const drawX = (elementW - drawW) / 2
  const drawY = (elementH - drawH) / 2

  const offsetX = (frame.offsetX / 100) * elementW
  const offsetY = (frame.offsetY / 100) * elementH

  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  ctx.clip()
  ctx.scale(PX_PER_MM, PX_PER_MM)
  ctx.translate(frame.wMm / 2, frame.hMm / 2)
  ctx.translate(offsetX, offsetY)
  ctx.rotate((rotation * Math.PI) / 180)
  ctx.scale(frame.zoom, frame.zoom)
  ctx.translate(-elementW / 2, -elementH / 2)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, drawX, drawY, drawW, drawH)
  ctx.restore()

  return canvas
}

export async function renderFrameJpeg(
  frame: Frame,
  imageUrl: string,
  quality = 0.92
): Promise<Uint8Array | null> {
  try {
    const img = await loadImage(imageUrl)
    const canvas = drawFrameToCanvas(frame, img)
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality)
    )
    if (!blob) return null
    return new Uint8Array(await blob.arrayBuffer())
  } catch {
    return null
  }
}

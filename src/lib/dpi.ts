import type { Frame, ImageMeta } from '../types/models'

export interface DpiInfo {
  dpiW: number
  dpiH: number
  effective: number
  low: boolean
}

export function frameDpi(image: ImageMeta | undefined, frame: Frame): DpiInfo | null {
  if (!image) return null
  const zoom = frame.zoom > 0 ? frame.zoom : 1
  const dpiW = (image.width * 25.4) / Math.max(1, frame.wMm) / zoom
  const dpiH = (image.height * 25.4) / Math.max(1, frame.hMm) / zoom
  const effective = frame.fit === 'cover' ? Math.min(dpiW, dpiH) : Math.max(dpiW, dpiH)
  return {
    dpiW: Math.round(dpiW),
    dpiH: Math.round(dpiH),
    effective: Math.round(effective),
    low: effective < 150
  }
}

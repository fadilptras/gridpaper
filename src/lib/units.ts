import type { Orientation } from '../types/models'

export const MM_PER_CM = 10
export const CM_PER_MM = 0.1
export const A4_SHORT_MM = 210
export const A4_LONG_MM = 297
export const MM_TO_CSS_PX = 96 / 25.4
export const MIN_FRAME_MM = 5
export const SNAP_MM = 1
export const ALIGN_SNAP_MM = 2

export function round(value: number, digits = 3): number {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function cmToMm(cm: number): number {
  return round(cm * MM_PER_CM, 3)
}

export function mmToCm(mm: number): number {
  return round(mm * CM_PER_MM, 2)
}

export function formatCm(mm: number): string {
  return mmToCm(mm).toFixed(2)
}

export function pageSizeMm(orientation: Orientation): { w: number; h: number } {
  return orientation === 'portrait'
    ? { w: A4_SHORT_MM, h: A4_LONG_MM }
    : { w: A4_LONG_MM, h: A4_SHORT_MM }
}

export interface ContentRect {
  xMm: number
  yMm: number
  wMm: number
  hMm: number
}

export function contentRect(orientation: Orientation, marginMm: number): ContentRect {
  const page = pageSizeMm(orientation)
  const margin = clamp(marginMm, 0, 50)
  return {
    xMm: margin,
    yMm: margin,
    wMm: Math.max(10, page.w - margin * 2),
    hMm: Math.max(10, page.h - margin * 2)
  }
}

export function canvasMmToPx(mm: number): number {
  return mm * MM_TO_CSS_PX
}

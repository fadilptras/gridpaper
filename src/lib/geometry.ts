import type { FitMode, Frame } from '../types/models'
import { clamp, MIN_FRAME_MM, round } from './units'

let counter = 0

export function uid(prefix = ''): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return prefix + crypto.randomUUID()
  }
  counter += 1
  return prefix + Date.now().toString(36) + counter.toString(36)
}

export interface FrameInit {
  xMm: number
  yMm: number
  wMm: number
  hMm: number
  rotation?: number
  fit?: FitMode
  imageId?: string
}

export function createFrame(init: FrameInit): Frame {
  return {
    id: uid('frame-'),
    xMm: round(init.xMm),
    yMm: round(init.yMm),
    wMm: round(Math.max(MIN_FRAME_MM, init.wMm)),
    hMm: round(Math.max(MIN_FRAME_MM, init.hMm)),
    rotation: init.rotation ?? 0,
    fit: init.fit ?? 'cover',
    imageId: init.imageId,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    imageRotation: 0
  }
}

export function normalizeImageRotation(value: number | undefined): number {
  const rotation = value ?? 0
  return ((Math.round(rotation / 90) * 90) % 360 + 360) % 360
}

export function cloneFrames(frames: Frame[]): Frame[] {
  return frames.map((frame) => ({ ...frame }))
}

export function normalizeFrame(frame: Frame): Frame {
  return {
    ...frame,
    xMm: round(frame.xMm),
    yMm: round(frame.yMm),
    wMm: round(Math.max(MIN_FRAME_MM, frame.wMm)),
    hMm: round(Math.max(MIN_FRAME_MM, frame.hMm)),
    rotation: round(((frame.rotation % 360) + 360) % 360),
    zoom: round(clamp(frame.zoom, 1, 4), 2),
    offsetX: round(clamp(frame.offsetX, -50, 50), 1),
    offsetY: round(clamp(frame.offsetY, -50, 50), 1),
    imageRotation: normalizeImageRotation(frame.imageRotation)
  }
}

export interface GridPreset {
  id: string
  label: string
  cols: number
  rows: number
}

export const GRID_PRESETS: GridPreset[] = [
  { id: '1x1', label: '1 × 1', cols: 1, rows: 1 },
  { id: '2x1', label: '2 × 1', cols: 2, rows: 1 },
  { id: '2x2', label: '2 × 2', cols: 2, rows: 2 },
  { id: '2x3', label: '2 × 3', cols: 2, rows: 3 },
  { id: '3x2', label: '3 × 2', cols: 3, rows: 2 },
  { id: '3x3', label: '3 × 3', cols: 3, rows: 3 }
]

export function buildGridFrames(
  cols: number,
  rows: number,
  area: { xMm: number; yMm: number; wMm: number; hMm: number },
  gapMm: number
): Frame[] {
  const safeCols = Math.max(1, Math.round(cols))
  const safeRows = Math.max(1, Math.round(rows))
  const gap = Math.max(0, gapMm)
  const cellW = (area.wMm - gap * (safeCols - 1)) / safeCols
  const cellH = (area.hMm - gap * (safeRows - 1)) / safeRows
  const frames: Frame[] = []

  for (let row = 0; row < safeRows; row += 1) {
    for (let col = 0; col < safeCols; col += 1) {
      frames.push(
        createFrame({
          xMm: area.xMm + col * (cellW + gap),
          yMm: area.yMm + row * (cellH + gap),
          wMm: cellW,
          hMm: cellH
        })
      )
    }
  }
  return frames
}

export function nextFramePosition(
  count: number,
  area: { xMm: number; yMm: number; wMm: number; hMm: number }
): { xMm: number; yMm: number; wMm: number; hMm: number } {
  const size = clamp(area.wMm * 0.4, 30, 100)
  const step = 8
  const offset = (count % 6) * step
  return {
    xMm: clamp(area.xMm + 8 + offset, area.xMm, area.xMm + area.wMm - size),
    yMm: clamp(area.yMm + 8 + offset, area.yMm, area.yMm + area.hMm - size),
    wMm: size,
    hMm: size
  }
}

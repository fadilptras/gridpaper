import type { Frame, Guides } from '../types/models'
import { ALIGN_SNAP_MM, clamp, SNAP_MM, round } from './units'

export interface SnapMoveInput {
  xMm: number
  yMm: number
  wMm: number
  hMm: number
  rotation: number
  others: Frame[]
  pageWMm: number
  pageHMm: number
}

export interface SnapMoveResult {
  xMm: number
  yMm: number
  guides: Guides
}

interface BestAlign {
  delta: number
  line: number
  distance: number
}

function collectLines(others: Frame[], axis: 'x' | 'y', pageWMm: number, pageHMm: number): number[] {
  const lines: number[] = []
  if (axis === 'x') {
    lines.push(0, pageWMm / 2, pageWMm)
    for (const frame of others) {
      lines.push(frame.xMm, frame.xMm + frame.wMm / 2, frame.xMm + frame.wMm)
    }
  } else {
    lines.push(0, pageHMm / 2, pageHMm)
    for (const frame of others) {
      lines.push(frame.yMm, frame.yMm + frame.hMm / 2, frame.yMm + frame.hMm)
    }
  }
  return lines
}

function findBestAlign(anchors: number[], lines: number[], threshold: number): BestAlign | null {
  let best: BestAlign | null = null
  for (const line of lines) {
    for (const anchor of anchors) {
      const delta = line - anchor
      const distance = Math.abs(delta)
      if (distance > threshold) continue
      if (!best || distance < best.distance) {
        best = { delta, line, distance }
      }
    }
  }
  return best
}

export function snapMove(input: SnapMoveInput): SnapMoveResult {
  const guides: Guides = { x: [], y: [] }
  const roundedX = Math.round(input.xMm / SNAP_MM) * SNAP_MM
  const roundedY = Math.round(input.yMm / SNAP_MM) * SNAP_MM

  if (input.rotation !== 0) {
    return {
      xMm: clamp(round(roundedX), 0, input.pageWMm - input.wMm),
      yMm: clamp(round(roundedY), 0, input.pageHMm - input.hMm),
      guides
    }
  }

  const xLines = collectLines(input.others, 'x', input.pageWMm, input.pageHMm)
  const yLines = collectLines(input.others, 'y', input.pageWMm, input.pageHMm)

  const alignX = findBestAlign(
    [roundedX, roundedX + input.wMm / 2, roundedX + input.wMm],
    xLines,
    ALIGN_SNAP_MM
  )
  const alignY = findBestAlign(
    [roundedY, roundedY + input.hMm / 2, roundedY + input.hMm],
    yLines,
    ALIGN_SNAP_MM
  )

  let x = roundedX
  let y = roundedY
  if (alignX) {
    x = roundedX + alignX.delta
    guides.x.push(round(alignX.line))
  }
  if (alignY) {
    y = roundedY + alignY.delta
    guides.y.push(round(alignY.line))
  }

  return {
    xMm: clamp(round(x), 0, Math.max(0, input.pageWMm - input.wMm)),
    yMm: clamp(round(y), 0, Math.max(0, input.pageHMm - input.hMm)),
    guides
  }
}

export function snapLength(valueMm: number): number {
  return Math.round(valueMm / SNAP_MM) * SNAP_MM
}

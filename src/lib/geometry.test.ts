import { describe, expect, it } from 'vitest'
import { buildGridFrames } from './geometry'
import { snapLength, snapMove } from './snapping'
import { createFrame } from './geometry'

describe('buildGridFrames', () => {
  it('lays out a 2x2 grid with gaps inside the content area', () => {
    const frames = buildGridFrames(2, 2, { xMm: 10, yMm: 10, wMm: 190, hMm: 277 }, 5)
    expect(frames).toHaveLength(4)
    expect(frames[0].xMm).toBe(10)
    expect(frames[0].yMm).toBe(10)
    expect(frames[0].wMm).toBe(92.5)
    expect(frames[0].hMm).toBe(136)
    expect(frames[1].xMm).toBe(107.5)
    expect(frames[2].yMm).toBe(151)
  })

  it('always creates at least one frame', () => {
    const frames = buildGridFrames(0, 0, { xMm: 0, yMm: 0, wMm: 100, hMm: 100 }, 0)
    expect(frames).toHaveLength(1)
    expect(frames[0].wMm).toBe(100)
    expect(frames[0].hMm).toBe(100)
  })
})

describe('snapping', () => {
  it('rounds to 1 mm', () => {
    expect(snapLength(10.4)).toBe(10)
    expect(snapLength(10.6)).toBe(11)
  })

  it('snaps a moving frame to a neighbouring edge', () => {
    const other = createFrame({ xMm: 50, yMm: 20, wMm: 40, hMm: 40 })
    const result = snapMove({
      xMm: 51.2,
      yMm: 21,
      wMm: 40,
      hMm: 40,
      rotation: 0,
      others: [other],
      pageWMm: 210,
      pageHMm: 297
    })
    expect(result.xMm).toBe(50)
    expect(result.yMm).toBe(20)
    expect(result.guides.x).toContain(50)
    expect(result.guides.y).toContain(20)
  })

  it('clamps a frame inside the page', () => {
    const result = snapMove({
      xMm: -20,
      yMm: 400,
      wMm: 60,
      hMm: 60,
      rotation: 0,
      others: [],
      pageWMm: 210,
      pageHMm: 297
    })
    expect(result.xMm).toBe(0)
    expect(result.yMm).toBe(237)
  })

  it('does not align rotated frames', () => {
    const other = createFrame({ xMm: 50, yMm: 20, wMm: 40, hMm: 40 })
    const result = snapMove({
      xMm: 51,
      yMm: 21,
      wMm: 40,
      hMm: 40,
      rotation: 30,
      others: [other],
      pageWMm: 210,
      pageHMm: 297
    })
    expect(result.xMm).toBe(51)
    expect(result.yMm).toBe(21)
    expect(result.guides.x).toHaveLength(0)
  })
})

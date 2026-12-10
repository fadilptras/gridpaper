import { describe, expect, it } from 'vitest'
import {
  cmToMm,
  contentRect,
  formatCm,
  mmToCm,
  pageSizeMm
} from './units'

describe('units', () => {
  it('converts cm to mm and back', () => {
    expect(cmToMm(2.5)).toBe(25)
    expect(mmToCm(25)).toBe(2.5)
    expect(mmToCm(cmToMm(3.14))).toBe(3.14)
  })

  it('formats cm with two decimals', () => {
    expect(formatCm(210)).toBe('21.00')
    expect(formatCm(125.5)).toBe('12.55')
  })

  it('returns an exact A4 page size', () => {
    expect(pageSizeMm('portrait')).toEqual({ w: 210, h: 297 })
    expect(pageSizeMm('landscape')).toEqual({ w: 297, h: 210 })
  })

  it('subtracts margins from the content area', () => {
    expect(contentRect('portrait', 10)).toEqual({ xMm: 10, yMm: 10, wMm: 190, hMm: 277 })
    expect(contentRect('landscape', 10)).toEqual({ xMm: 10, yMm: 10, wMm: 277, hMm: 190 })
  })
})

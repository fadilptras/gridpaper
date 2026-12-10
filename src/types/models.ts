export type Orientation = 'portrait' | 'landscape'
export type AppMode = 'template' | 'document'
export type FitMode = 'cover' | 'contain'

export interface Frame {
  id: string
  xMm: number
  yMm: number
  wMm: number
  hMm: number
  rotation: number
  fit: FitMode
  imageId?: string
  zoom: number
  offsetX: number
  offsetY: number
  imageRotation: number
}

export interface Template {
  id: string
  name: string
  orientation: Orientation
  marginMm: number
  gapMm: number
  frames: Frame[]
  createdAt: number
  updatedAt: number
}

export interface Project {
  id: string
  templateId: string | null
  templateName: string
  orientation: Orientation
  marginMm: number
  gapMm: number
  frames: Frame[]
  updatedAt: number
}

export interface ImageMeta {
  id: string
  name: string
  width: number
  height: number
  thumb: string
  createdAt: number
}

export interface Guides {
  x: number[]
  y: number[]
}

export interface HistoryState {
  past: Frame[][]
  future: Frame[][]
}

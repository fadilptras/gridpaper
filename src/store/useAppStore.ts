import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { useShallow } from 'zustand/react/shallow'
import type {
  AppMode,
  Frame,
  Guides,
  HistoryState,
  ImageMeta,
  Orientation,
  Project,
  Template
} from '../types/models'
import {
  buildGridFrames,
  cloneFrames,
  createFrame,
  nextFramePosition,
  normalizeFrame,
  uid
} from '../lib/geometry'
import { cmToMm, contentRect, pageSizeMm } from '../lib/units'
import { deleteImageBlob, loadImageBlob, saveImageBlob } from '../lib/imageStore'
import { readImageFile } from '../lib/imageUtils'

export interface Toast {
  id: number
  message: string
}

export interface AppState {
  mode: AppMode
  templates: Template[]
  activeTemplateId: string | null
  project: Project | null
  images: ImageMeta[]
  imageUrls: Record<string, string>
  selection: string[]
  zoom: number
  showGrid: boolean
  showSafeArea: boolean
  guides: Guides
  history: HistoryState
  printOpen: boolean
  exporting: 'pdf' | 'docx' | null
  toast: Toast | null

  setMode: (mode: AppMode) => void
  setZoom: (zoom: number) => void
  toggleGrid: () => void
  toggleSafeArea: () => void
  setGuides: (guides: Guides) => void
  setPrintOpen: (open: boolean) => void
  setExporting: (kind: 'pdf' | 'docx' | null) => void
  notify: (message: string) => void
  clearToast: () => void

  createTemplate: (name?: string, orientation?: Orientation) => string
  deleteTemplate: (id: string) => void
  duplicateTemplate: (id: string) => void
  setActiveTemplate: (id: string | null) => void
  patchTemplate: (
    patch: Partial<Pick<Template, 'name' | 'orientation' | 'marginMm' | 'gapMm'>>
  ) => void
  createProjectFromTemplate: (templateId: string) => void
  clearProject: () => void

  addFrame: () => void
  applyGridPreset: (cols: number, rows: number) => void
  deleteSelected: () => void
  duplicateSelected: () => void
  selectFrame: (id: string | null, additive?: boolean) => void
  clearSelection: () => void
  updateFrame: (id: string, patch: Partial<Frame>, record?: boolean) => void
  assignImage: (frameId: string, imageId: string) => void
  rotateImage: (frameId: string, delta: number) => void
  addFreeImage: (imageId: string, xMm: number, yMm: number) => void
  autoFillImages: () => void

  snapshot: () => void
  undo: () => void
  redo: () => void

  addImages: (files: File[]) => Promise<ImageMeta[]>
  removeImage: (id: string) => void
  hydrateImageUrls: () => Promise<void>
}

export function getActiveTemplate(state: AppState): Template | undefined {
  return state.templates.find((template) => template.id === state.activeTemplateId)
}

const EMPTY_FRAMES: Frame[] = []

export function getCurrentFrames(state: AppState): Frame[] {
  if (state.mode === 'template') {
    return getActiveTemplate(state)?.frames ?? []
  }
  return state.project?.frames ?? []
}

export function getPageInfo(state: AppState): {
  orientation: Orientation
  marginMm: number
  gapMm: number
  frames: Frame[]
} {
  if (state.mode === 'template') {
    const template = getActiveTemplate(state)
    if (template) {
      return {
        orientation: template.orientation,
        marginMm: template.marginMm,
        gapMm: template.gapMm,
        frames: template.frames
      }
    }
  } else if (state.project) {
    return {
      orientation: state.project.orientation,
      marginMm: state.project.marginMm,
      gapMm: state.project.gapMm,
      frames: state.project.frames
    }
  }
  return { orientation: 'portrait', marginMm: 10, gapMm: 5, frames: EMPTY_FRAMES }
}

function commitFrames(state: AppState, frames: Frame[]): Partial<AppState> {
  if (state.mode === 'template' && state.activeTemplateId) {
    return {
      templates: state.templates.map((template) =>
        template.id === state.activeTemplateId
          ? { ...template, frames, updatedAt: Date.now() }
          : template
      )
    }
  }
  if (state.mode === 'document' && state.project) {
    return {
      project: { ...state.project, frames, updatedAt: Date.now() }
    }
  }
  return {}
}

const emptyHistory = (): HistoryState => ({ past: [], future: [] })

function templateDefaults(orientation: Orientation, index: number): Template {
  const marginMm = cmToMm(1)
  const gapMm = cmToMm(0.5)
  const area = contentRect(orientation, marginMm)
  return {
    id: uid('tpl-'),
    name: `Layout ${index}`,
    orientation,
    marginMm,
    gapMm,
    frames: buildGridFrames(2, 2, area, gapMm),
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
}

function projectFromTemplate(template: Template): Project {
  return {
    id: uid('doc-'),
    templateId: template.id,
    templateName: template.name,
    orientation: template.orientation,
    marginMm: template.marginMm,
    gapMm: template.gapMm,
    frames: cloneFrames(template.frames).map((frame) => ({
      ...frame,
      id: uid('frame-'),
      imageId: undefined,
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
      imageRotation: 0
    })),
    updatedAt: Date.now()
  }
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      mode: 'template',
      templates: [],
      activeTemplateId: null,
      project: null,
      images: [],
      imageUrls: {},
      selection: [],
      zoom: 0.8,
      showGrid: false,
      showSafeArea: true,
      guides: { x: [], y: [] },
      history: emptyHistory(),
      printOpen: false,
      exporting: null,
      toast: null,

      setMode: (mode) =>
        set((state) => {
          const activeTemplateId =
            mode === 'template' && !state.activeTemplateId && state.templates.length > 0
              ? state.templates[0].id
              : state.activeTemplateId
          let project = state.project
          if (mode === 'document' && !project && state.templates.length > 0) {
            const template =
              state.templates.find((item) => item.id === activeTemplateId) ?? state.templates[0]
            project = projectFromTemplate(template)
          }
          return {
            mode,
            activeTemplateId,
            project,
            selection: [],
            guides: { x: [], y: [] },
            history: emptyHistory()
          }
        }),
      setZoom: (zoom) => set({ zoom: Math.min(2.5, Math.max(0.2, zoom)) }),
      toggleGrid: () => set((state) => ({ showGrid: !state.showGrid })),
      toggleSafeArea: () => set((state) => ({ showSafeArea: !state.showSafeArea })),
      setGuides: (guides) => set({ guides }),
      setPrintOpen: (open) => set({ printOpen: open }),
      setExporting: (kind) => set({ exporting: kind }),
      notify: (message) => set({ toast: { id: Date.now(), message } }),
      clearToast: () => set({ toast: null }),

      createTemplate: (name, orientation = 'portrait') => {
        const template = templateDefaults(orientation, get().templates.length + 1)
        if (name && name.trim()) template.name = name.trim()
        set((state) => ({
          templates: [...state.templates, template],
          activeTemplateId: template.id,
          mode: 'template',
          selection: [],
          guides: { x: [], y: [] },
          history: emptyHistory()
        }))
        return template.id
      },

      deleteTemplate: (id) =>
        set((state) => {
          const templates = state.templates.filter((template) => template.id !== id)
          let activeTemplateId = state.activeTemplateId
          if (activeTemplateId === id) {
            activeTemplateId = templates[0]?.id ?? null
          }
          return {
            templates,
            activeTemplateId,
            selection: [],
            history: emptyHistory()
          }
        }),

      duplicateTemplate: (id) =>
        set((state) => {
          const source = state.templates.find((template) => template.id === id)
          if (!source) return {}
          const copy: Template = {
            ...source,
            id: uid('tpl-'),
            name: `${source.name} (salinan)`,
            frames: cloneFrames(source.frames).map((frame) => ({
              ...frame,
              id: uid('frame-'),
              imageId: undefined,
              zoom: 1,
              offsetX: 0,
              offsetY: 0
            })),
            createdAt: Date.now(),
            updatedAt: Date.now()
          }
          return {
            templates: [...state.templates, copy],
            activeTemplateId: copy.id,
            mode: 'template',
            selection: [],
            history: emptyHistory()
          }
        }),

      setActiveTemplate: (id) =>
        set({
          activeTemplateId: id,
          mode: 'template',
          selection: [],
          guides: { x: [], y: [] },
          history: emptyHistory()
        }),

      patchTemplate: (patch) =>
        set((state) => {
          if (!state.activeTemplateId) return {}
          return {
            templates: state.templates.map((template) =>
              template.id === state.activeTemplateId
                ? { ...template, ...patch, updatedAt: Date.now() }
                : template
            )
          }
        }),

      createProjectFromTemplate: (templateId) => {
        const template = get().templates.find((item) => item.id === templateId)
        if (!template) return
        const project = projectFromTemplate(template)
        set({
          project,
          mode: 'document',
          selection: [],
          guides: { x: [], y: [] },
          history: emptyHistory()
        })
      },

      clearProject: () =>
        set({
          project: null,
          selection: [],
          guides: { x: [], y: [] },
          history: emptyHistory()
        }),

      addFrame: () => {
        const state = get()
        const page = getPageInfo(state)
        const area = contentRect(page.orientation, page.marginMm)
        const position = nextFramePosition(page.frames.length, area)
        state.snapshot()
        const frame = createFrame(position)
        set((current) => ({
          ...commitFrames(current, [...getCurrentFrames(current), frame]),
          selection: [frame.id]
        }))
      },

      applyGridPreset: (cols, rows) => {
        const state = get()
        const page = getPageInfo(state)
        const area = contentRect(page.orientation, page.marginMm)
        const frames = buildGridFrames(cols, rows, area, page.gapMm)
        state.snapshot()
        set((current) => ({
          ...commitFrames(current, frames),
          selection: []
        }))
      },

      deleteSelected: () => {
        const state = get()
        if (state.selection.length === 0) return
        const selected = new Set(state.selection)
        const frames = getCurrentFrames(state).filter((frame) => !selected.has(frame.id))
        state.snapshot()
        set((current) => ({
          ...commitFrames(current, frames),
          selection: []
        }))
      },

      duplicateSelected: () => {
        const state = get()
        if (state.selection.length === 0) return
        const selected = new Set(state.selection)
        const frames = getCurrentFrames(state)
        const copies = frames
          .filter((frame) => selected.has(frame.id))
          .map((frame) =>
            normalizeFrame({
              ...frame,
              id: uid('frame-'),
              xMm: frame.xMm + 5,
              yMm: frame.yMm + 5
            })
          )
        state.snapshot()
        set((current) => ({
          ...commitFrames(current, [...getCurrentFrames(current), ...copies]),
          selection: copies.map((frame) => frame.id)
        }))
      },

      selectFrame: (id, additive = false) =>
        set((state) => {
          if (id === null) return { selection: [] }
          if (additive) {
            return state.selection.includes(id)
              ? { selection: state.selection.filter((item) => item !== id) }
              : { selection: [...state.selection, id] }
          }
          return { selection: [id] }
        }),

      clearSelection: () => set({ selection: [] }),

      updateFrame: (id, patch, record = true) => {
        const state = get()
        if (record) state.snapshot()
        const frames = getCurrentFrames(state).map((frame) =>
          frame.id === id ? normalizeFrame({ ...frame, ...patch }) : frame
        )
        set((current) => commitFrames(current, frames))
      },

      assignImage: (frameId, imageId) => {
        const state = get()
        state.snapshot()
        const frames = getCurrentFrames(state).map((frame) =>
          frame.id === frameId
            ? {
                ...frame,
                imageId,
                zoom: 1,
                offsetX: 0,
                offsetY: 0,
                imageRotation: 0
              }
            : frame
        )
        set((current) => commitFrames(current, frames))
      },

      rotateImage: (frameId, delta) => {
        const state = get()
        const target = getCurrentFrames(state).find((frame) => frame.id === frameId)
        if (!target || !target.imageId) return
        state.snapshot()
        const frames = getCurrentFrames(state).map((frame) =>
          frame.id === frameId
            ? normalizeFrame({
                ...frame,
                imageRotation: (frame.imageRotation ?? 0) + delta
              })
            : frame
        )
        set((current) => commitFrames(current, frames))
      },

      addFreeImage: (imageId, xMm, yMm) => {
        const state = get()
        const page = getPageInfo(state)
        const pageSize = pageSizeMm(page.orientation)
        const image = state.images.find((item) => item.id === imageId)
        const aspect = image ? image.height / image.width : 1
        let wMm = 80
        let hMm = wMm * aspect
        if (hMm > 140) {
          hMm = 140
          wMm = hMm / aspect
        }
        if (hMm < 30) {
          hMm = 30
          wMm = hMm / aspect
        }
        wMm = Math.min(wMm, pageSize.w - 4)
        hMm = Math.min(hMm, pageSize.h - 4)
        const x = Math.min(Math.max(0, xMm - wMm / 2), pageSize.w - wMm)
        const y = Math.min(Math.max(0, yMm - hMm / 2), pageSize.h - hMm)
        const frame = createFrame({ xMm: x, yMm: y, wMm, hMm, imageId })
        state.snapshot()
        set((current) => ({
          ...commitFrames(current, [...getCurrentFrames(current), frame]),
          selection: [frame.id]
        }))
      },

      autoFillImages: () => {
        const state = get()
        const frames = getCurrentFrames(state)
        const used = new Set(
          frames.map((frame) => frame.imageId).filter((value): value is string => Boolean(value))
        )
        const unused = state.images.filter((image) => !used.has(image.id))
        if (unused.length === 0) {
          state.notify('Tidak ada foto baru untuk diisi')
          return
        }
        let index = 0
        const next = frames.map((frame) => {
          if (frame.imageId) return frame
          const image = unused[index]
          if (!image) return frame
          index += 1
          return { ...frame, imageId: image.id, zoom: 1, offsetX: 0, offsetY: 0, imageRotation: 0 }
        })
        if (index === 0) {
          state.notify('Semua slot sudah terisi')
          return
        }
        state.snapshot()
        set((current) => commitFrames(current, next))
        state.notify(`${index} foto ditempatkan ke slot kosong`)
      },

      snapshot: () => {
        const state = get()
        const snapshot = cloneFrames(getCurrentFrames(state))
        set((current) => ({
          history: {
            past: [...current.history.past, snapshot].slice(-60),
            future: []
          }
        }))
      },

      undo: () => {
        const state = get()
        const past = [...state.history.past]
        const previous = past.pop()
        if (!previous) return
        const currentFrames = cloneFrames(getCurrentFrames(state))
        set((current) => ({
          ...commitFrames(current, previous),
          history: { past, future: [currentFrames, ...current.history.future].slice(0, 60) },
          selection: []
        }))
      },

      redo: () => {
        const state = get()
        const future = [...state.history.future]
        const next = future.shift()
        if (!next) return
        const currentFrames = cloneFrames(getCurrentFrames(state))
        set((current) => ({
          ...commitFrames(current, next),
          history: { past: [...current.history.past, currentFrames].slice(-60), future },
          selection: []
        }))
      },

      addImages: async (files) => {
        const added: ImageMeta[] = []
        for (const file of files) {
          try {
            const { meta, blob } = await readImageFile(file)
            await saveImageBlob(meta.id, blob)
            const url = URL.createObjectURL(blob)
            set((state) => ({
              images: [...state.images, meta],
              imageUrls: { ...state.imageUrls, [meta.id]: url }
            }))
            added.push(meta)
          } catch (error) {
            get().notify(error instanceof Error ? error.message : 'Gagal menambah gambar')
          }
        }
        return added
      },

      removeImage: (id) => {
        const state = get()
        const url = state.imageUrls[id]
        if (url) URL.revokeObjectURL(url)
        void deleteImageBlob(id)
        const frames = getCurrentFrames(state).map((frame) =>
          frame.imageId === id
            ? {
                ...frame,
                imageId: undefined,
                zoom: 1,
                offsetX: 0,
                offsetY: 0,
                imageRotation: 0
              }
            : frame
        )
        set((current) => {
          const imageUrls = { ...current.imageUrls }
          delete imageUrls[id]
          return {
            images: current.images.filter((image) => image.id !== id),
            imageUrls,
            ...commitFrames(current, frames)
          }
        })
      },

      hydrateImageUrls: async () => {
        const { images, imageUrls } = get()
        for (const meta of images) {
          if (imageUrls[meta.id]) continue
          try {
            const blob = await loadImageBlob(meta.id)
            if (!blob) continue
            const url = URL.createObjectURL(blob)
            set((state) => ({
              imageUrls: { ...state.imageUrls, [meta.id]: url }
            }))
          } catch {
            // ignore missing blob
          }
        }
      }
    }),
    {
      name: 'photobooth-a4-store',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        mode: state.mode,
        templates: state.templates,
        activeTemplateId: state.activeTemplateId,
        project: state.project,
        images: state.images,
        zoom: state.zoom,
        showGrid: state.showGrid,
        showSafeArea: state.showSafeArea
      })
    }
  )
)


export function usePageInfoState() {
  return useAppStore(useShallow((state) => getPageInfo(state)))
}


import { useEffect, useRef } from 'react'
import type { DragEvent } from 'react'
import { useAppStore, usePageInfoState } from '../../store/useAppStore'
import { canvasMmToPx, contentRect, pageSizeMm } from '../../lib/units'
import { FrameElement } from './FrameElement'

export function PageSurface() {
  const { orientation, marginMm, frames } = usePageInfoState()
  const mode = useAppStore((state) => state.mode)
  const selection = useAppStore((state) => state.selection)
  const zoom = useAppStore((state) => state.zoom)
  const showGrid = useAppStore((state) => state.showGrid)
  const showSafeArea = useAppStore((state) => state.showSafeArea)
  const guides = useAppStore((state) => state.guides)
  const clearSelection = useAppStore((state) => state.clearSelection)
  const pageRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const page = pageSizeMm(orientation)
  const content = contentRect(orientation, marginMm)

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pagePxW = canvasMmToPx(page.w)
    const pagePxH = canvasMmToPx(page.h)
    const next = Math.min(
      (rect.width - 64) / pagePxW,
      (rect.height - 118) / pagePxH
    )
    useAppStore.getState().setZoom(Math.min(2.5, Math.max(0.2, next)))
  }, [page.w, page.h])

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
  }

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    const pageEl = pageRef.current
    if (!pageEl) return
    const store = useAppStore.getState()
    const rect = pageEl.getBoundingClientRect()
    const pxPerMm = rect.width / page.w
    const xMm = (event.clientX - rect.left) / pxPerMm
    const yMm = (event.clientY - rect.top) / pxPerMm

    const imageId = event.dataTransfer.getData('application/x-pb-image')
    if (imageId) {
      store.addFreeImage(imageId, xMm, yMm)
      return
    }

    const files = Array.from(event.dataTransfer.files)
    if (files.length === 0) return
    const metas = await store.addImages(files)
    if (metas.length > 0) store.autoFillImages()
  }

  return (
    <div className="stage-scroll" ref={scrollRef} onPointerDown={() => clearSelection()}>
      <div
        className="page-outer"
        style={{
          width: `${canvasMmToPx(page.w) * zoom}px`,
          height: `${canvasMmToPx(page.h) * zoom}px`
        }}
      >
        <div
          ref={pageRef}
          className={`page${showGrid ? ' show-grid' : ''}`}
          style={{
            width: `${page.w}mm`,
            height: `${page.h}mm`,
            transform: `scale(${zoom})`
          }}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onPointerDown={(event) => {
            if (event.target === event.currentTarget) clearSelection()
          }}
        >
          {showSafeArea ? (
            <div
              className="safe-area"
              style={{
                left: `${content.xMm}mm`,
                top: `${content.yMm}mm`,
                width: `${content.wMm}mm`,
                height: `${content.hMm}mm`
              }}
            />
          ) : null}

          {frames.map((frame, index) => (
            <FrameElement
              key={frame.id}
              frame={frame}
              index={index}
              selected={selection.includes(frame.id)}
              pageRef={pageRef}
              pageWMm={page.w}
              pageHMm={page.h}
              mode={mode}
            />
          ))}

          {guides.x.map((line, index) => (
            <div key={`gx-${index}`} className="guide guide-x" style={{ left: `${line}mm` }} />
          ))}
          {guides.y.map((line, index) => (
            <div key={`gy-${index}`} className="guide guide-y" style={{ top: `${line}mm` }} />
          ))}
        </div>
      </div>
    </div>
  )
}

import { useRef } from 'react'
import type {
  CSSProperties,
  DragEvent,
  PointerEvent as ReactPointerEvent,
  RefObject
} from 'react'
import type { Frame } from '../../types/models'
import { getCurrentFrames, useAppStore } from '../../store/useAppStore'
import { MIN_FRAME_MM, clamp, formatCm } from '../../lib/units'
import { snapLength, snapMove } from '../../lib/snapping'
import { FrameImage } from './FrameImage'

type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

const RESIZE_HANDLES: ResizeDirection[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']

interface FrameElementProps {
  frame: Frame
  index: number
  selected: boolean
  pageRef: RefObject<HTMLDivElement | null>
  pageWMm: number
  pageHMm: number
  mode: 'template' | 'document'
}

export function FrameElement({
  frame,
  index,
  selected,
  pageRef,
  pageWMm,
  pageHMm,
  mode
}: FrameElementProps) {
  const elementRef = useRef<HTMLDivElement>(null)
  const imageUrl = useAppStore((state) =>
    frame.imageId ? state.imageUrls[frame.imageId] : undefined
  )
  const selectFrame = useAppStore((state) => state.selectFrame)
  const updateFrame = useAppStore((state) => state.updateFrame)
  const rotateImage = useAppStore((state) => state.rotateImage)

  const getMetrics = () => {
    const pageEl = pageRef.current
    if (!pageEl) return null
    const rect = pageEl.getBoundingClientRect()
    return { rect, pxPerMm: rect.width / pageWMm }
  }

  const beginMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    selectFrame(frame.id, event.shiftKey)

    const metrics = getMetrics()
    if (!metrics) return
    const { pxPerMm } = metrics
    const startClientX = event.clientX
    const startClientY = event.clientY
    const startX = frame.xMm
    const startY = frame.yMm
    const startW = frame.wMm
    const startH = frame.hMm
    const rotation = frame.rotation
    let started = false

    const onMove = (moveEvent: PointerEvent) => {
      const dx = (moveEvent.clientX - startClientX) / pxPerMm
      const dy = (moveEvent.clientY - startClientY) / pxPerMm
      if (!started && Math.abs(dx) + Math.abs(dy) < 0.2) return
      const store = useAppStore.getState()
      if (!started) {
        store.snapshot()
        started = true
        document.body.classList.add('is-dragging')
      }
      const others = getCurrentFrames(store).filter((item) => item.id !== frame.id)
      const result = snapMove({
        xMm: startX + dx,
        yMm: startY + dy,
        wMm: startW,
        hMm: startH,
        rotation,
        others,
        pageWMm,
        pageHMm
      })
      store.updateFrame(frame.id, { xMm: result.xMm, yMm: result.yMm }, false)
      store.setGuides(result.guides)
    }

    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      document.body.classList.remove('is-dragging')
      useAppStore.getState().setGuides({ x: [], y: [] })
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const beginResize = (
    event: ReactPointerEvent<HTMLDivElement>,
    direction: ResizeDirection
  ) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const metrics = getMetrics()
    if (!metrics) return
    const { pxPerMm } = metrics
    const startClientX = event.clientX
    const startClientY = event.clientY
    const start = { x: frame.xMm, y: frame.yMm, w: frame.wMm, h: frame.hMm }
    let started = false

    const onMove = (moveEvent: PointerEvent) => {
      const dx = (moveEvent.clientX - startClientX) / pxPerMm
      const dy = (moveEvent.clientY - startClientY) / pxPerMm
      let x = start.x
      let y = start.y
      let w = start.w
      let h = start.h

      if (direction.includes('e')) w = start.w + dx
      if (direction.includes('w')) w = start.w - dx
      if (direction.includes('s')) h = start.h + dy
      if (direction.includes('n')) h = start.h - dy

      w = Math.max(MIN_FRAME_MM, snapLength(w))
      h = Math.max(MIN_FRAME_MM, snapLength(h))
      if (direction.includes('w')) x = start.x + start.w - w
      if (direction.includes('n')) y = start.y + start.h - h

      x = clamp(x, 0, Math.max(0, pageWMm - MIN_FRAME_MM))
      y = clamp(y, 0, Math.max(0, pageHMm - MIN_FRAME_MM))
      w = clamp(w, MIN_FRAME_MM, pageWMm - x)
      h = clamp(h, MIN_FRAME_MM, pageHMm - y)

      const store = useAppStore.getState()
      if (!started) {
        store.snapshot()
        started = true
      }
      store.updateFrame(frame.id, { xMm: x, yMm: y, wMm: w, hMm: h }, false)
    }

    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const beginRotate = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const element = elementRef.current
    if (!element) return
    const rect = element.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    const startAngle = (Math.atan2(event.clientY - centerY, event.clientX - centerX) * 180) / Math.PI
    const startRotation = frame.rotation
    let started = false

    const onMove = (moveEvent: PointerEvent) => {
      const angle =
        (Math.atan2(moveEvent.clientY - centerY, moveEvent.clientX - centerX) * 180) / Math.PI
      let rotation = ((startRotation + (angle - startAngle)) % 360 + 360) % 360
      const nearest = Math.round(rotation / 15) * 15
      rotation = Math.abs(rotation - nearest) <= 4 ? nearest : Math.round(rotation)
      rotation = ((rotation % 360) + 360) % 360
      const store = useAppStore.getState()
      if (!started) {
        store.snapshot()
        started = true
      }
      store.updateFrame(frame.id, { rotation }, false)
      store.setGuides({ x: [], y: [] })
    }

    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    event.dataTransfer.dropEffect = 'copy'
  }

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const store = useAppStore.getState()
    const imageId = event.dataTransfer.getData('application/x-pb-image')
    if (imageId) {
      store.assignImage(frame.id, imageId)
      return
    }
    const files = Array.from(event.dataTransfer.files)
    if (files.length === 0) return
    const metas = await store.addImages(files)
    if (metas[0]) store.assignImage(frame.id, metas[0].id)
    if (metas.length > 1) store.autoFillImages()
  }

  const style: CSSProperties = {
    left: `${frame.xMm}mm`,
    top: `${frame.yMm}mm`,
    width: `${frame.wMm}mm`,
    height: `${frame.hMm}mm`,
    transform: frame.rotation ? `rotate(${frame.rotation}deg)` : undefined
  }

  return (
    <div
      ref={elementRef}
      data-frame-id={frame.id}
      className={`frame${selected ? ' is-selected' : ''}${imageUrl ? ' has-image' : ''}`}
      style={style}
      onPointerDown={beginMove}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      title={imageUrl ? 'Geser untuk memindah kotak, tarik foto untuk mengganti' : 'Tarik foto ke sini'}
    >
      {imageUrl ? (
        <div className="frame-clip">
          <FrameImage frame={frame} src={imageUrl} />
        </div>
      ) : (
        <div className="frame-placeholder">
          <span className="frame-placeholder-icon">＋</span>
          <span>{mode === 'template' ? `Kotak ${index + 1}` : 'Tarik foto'}</span>
          {mode === 'template' ? (
            <span className="frame-placeholder-dim">
              {formatCm(frame.wMm)} × {formatCm(frame.hMm)} cm
            </span>
          ) : null}
        </div>
      )}

      {selected && imageUrl ? (
        <div className="frame-toolbar" onPointerDown={(event) => event.stopPropagation()}>
          <button
            type="button"
            title="Putar foto ke kiri"
            onClick={() => rotateImage(frame.id, -90)}
          >
            ⟲
          </button>
          <button
            type="button"
            title="Putar foto ke kanan"
            onClick={() => rotateImage(frame.id, 90)}
          >
            ⟳
          </button>
        </div>
      ) : null}

      {selected ? (
        <div className="rotate-handle" onPointerDown={beginRotate} title="Putar kotak" />
      ) : null}

      {selected && frame.rotation === 0
        ? RESIZE_HANDLES.map((direction) => (
            <div
              key={direction}
              className={`resize-handle resize-${direction}`}
              onPointerDown={(event) => beginResize(event, direction)}
            />
          ))
        : null}
    </div>
  )
}

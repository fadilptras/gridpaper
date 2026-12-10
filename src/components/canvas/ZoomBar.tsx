import { useAppStore, usePageInfoState } from '../../store/useAppStore'
import { canvasMmToPx, pageSizeMm } from '../../lib/units'

export function ZoomBar() {
  const zoom = useAppStore((state) => state.zoom)
  const setZoom = useAppStore((state) => state.setZoom)
  const showGrid = useAppStore((state) => state.showGrid)
  const toggleGrid = useAppStore((state) => state.toggleGrid)
  const showSafeArea = useAppStore((state) => state.showSafeArea)
  const toggleSafeArea = useAppStore((state) => state.toggleSafeArea)
  const { orientation } = usePageInfoState()
  const page = pageSizeMm(orientation)

  const fit = () => {
    const availableW = Math.max(320, window.innerWidth - 660)
    const availableH = Math.max(320, window.innerHeight - 210)
    const next = Math.min(
      availableW / canvasMmToPx(page.w),
      availableH / canvasMmToPx(page.h)
    )
    setZoom(Math.min(2.5, Math.max(0.2, next)))
  }

  return (
    <div className="zoombar">
      <button type="button" onClick={() => setZoom(zoom - 0.1)} title="Perkecil">
        −
      </button>
      <span className="zoom-value">{Math.round(zoom * 100)}%</span>
      <button type="button" onClick={() => setZoom(zoom + 0.1)} title="Perbesar">
        +
      </button>
      <button type="button" className="ghost" onClick={fit}>
        Fit
      </button>
      <span className="zoombar-divider" />
      <label className="check compact">
        <input type="checkbox" checked={showGrid} onChange={toggleGrid} /> Grid
      </label>
      <label className="check compact">
        <input type="checkbox" checked={showSafeArea} onChange={toggleSafeArea} /> Area aman
      </label>
    </div>
  )
}

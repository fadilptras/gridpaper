import { useEffect } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { canvasMmToPx, mmToCm, pageSizeMm } from '../../lib/units'
import { PrintPage } from './PrintPage'

export function PrintPreview() {
  const project = useAppStore((state) => state.project)
  const imageUrls = useAppStore((state) => state.imageUrls)
  const setPrintOpen = useAppStore((state) => state.setPrintOpen)

  useEffect(() => {
    const onAfterPrint = () => setPrintOpen(false)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPrintOpen(false)
    }
    window.addEventListener('afterprint', onAfterPrint)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('afterprint', onAfterPrint)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [setPrintOpen])

  if (!project) return null

  const page = pageSizeMm(project.orientation)
  const pagePxW = canvasMmToPx(page.w)
  const pagePxH = canvasMmToPx(page.h)
  const availableW = Math.min(440, Math.max(260, window.innerWidth * 0.42))
  const availableH = Math.max(280, window.innerHeight * 0.6)
  const scale = Math.min(availableW / pagePxW, availableH / pagePxH)
  const width = pagePxW * scale
  const height = pagePxH * scale

  return (
    <div className="modal-backdrop" onClick={() => setPrintOpen(false)}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <header className="modal-head">
          <div>
            <h2>Pratinjau Cetak</h2>
            <p className="hint">
              {project.templateName} · {mmToCm(page.w).toFixed(2)} × {mmToCm(page.h).toFixed(2)}{' '}
              cm
            </p>
          </div>
          <button type="button" className="ghost" onClick={() => setPrintOpen(false)}>
            Tutup
          </button>
        </header>

        <div className="modal-body">
          <div
            className="print-preview"
            style={{ width: `${width}px`, height: `${height}px` }}
          >
            <div
              style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}
            >
              <PrintPage project={project} imageUrls={imageUrls} preview />
            </div>
          </div>

          <aside className="print-tips">
            <h3>Supaya ukuran akurat</h3>
            <ol>
              <li>Pilih kertas <strong>A4</strong>.</li>
              <li>
                Set <strong>Scale 100%</strong> / Actual size. Jangan “Fit to page”.
              </li>
              <li>
                Set <strong>Margins: None</strong>. Margin 10 mm sudah dihitung di dokumen.
              </li>
            </ol>
            <div className="button-row">
              <button type="button" className="primary block" onClick={() => window.print()}>
                Cetak Sekarang
              </button>
            </div>
            <p className="hint">
              Tombol cetak membuka dialog print browser. Ukuran kertas mengikuti pengaturan A4
              di atas.
            </p>
          </aside>
        </div>
      </div>
    </div>
  )
}

import { useAppStore } from '../../store/useAppStore'
import { mmToCm, pageSizeMm } from '../../lib/units'

export function DocumentInfo() {
  const project = useAppStore((state) => state.project)
  const setPrintOpen = useAppStore((state) => state.setPrintOpen)

  if (!project) {
    return (
      <section className="panel-section">
        <h2>Dokumen</h2>
        <p className="hint">Belum ada dokumen. Pilih template di panel kiri untuk memulai.</p>
      </section>
    )
  }

  const page = pageSizeMm(project.orientation)
  const filled = project.frames.filter((frame) => frame.imageId).length

  return (
    <section className="panel-section">
      <h2>Dokumen</h2>
      <div className="info-grid">
        <div>
          <span>Template</span>
          <strong>{project.templateName}</strong>
        </div>
        <div>
          <span>Orientasi</span>
          <strong>{project.orientation === 'portrait' ? 'Vertikal' : 'Horizontal'}</strong>
        </div>
        <div>
          <span>Ukuran kertas</span>
          <strong>
            {mmToCm(page.w).toFixed(2)} × {mmToCm(page.h).toFixed(2)} cm
          </strong>
        </div>
        <div>
          <span>Margin</span>
          <strong>{mmToCm(project.marginMm).toFixed(2)} cm</strong>
        </div>
        <div>
          <span>Slot terisi</span>
          <strong>
            {filled} / {project.frames.length}
          </strong>
        </div>
      </div>

      <button type="button" className="primary block" onClick={() => setPrintOpen(true)}>
        Pratinjau & Cetak
      </button>
      <p className="hint">
        Saat mencetak: pilih kertas A4, <strong>Scale 100%</strong> (Actual size), dan{' '}
        <strong>Margins: None</strong>. Jangan gunakan “Fit to page”.
      </p>
    </section>
  )
}

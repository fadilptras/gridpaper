import { useAppStore, usePageInfoState } from '../../store/useAppStore'
import { TemplateSettings } from '../template/TemplateSettings'
import { DocumentInfo } from '../document/DocumentInfo'
import { FrameProperties } from '../canvas/FrameProperties'

export function PropertiesPanel() {
  const mode = useAppStore((state) => state.mode)
  const templates = useAppStore((state) => state.templates)
  const activeTemplateId = useAppStore((state) => state.activeTemplateId)
  const selection = useAppStore((state) => state.selection)
  const duplicateSelected = useAppStore((state) => state.duplicateSelected)
  const deleteSelected = useAppStore((state) => state.deleteSelected)
  const { frames } = usePageInfoState()

  const template = templates.find((item) => item.id === activeTemplateId)
  const selectedFrame =
    selection.length === 1 ? frames.find((frame) => frame.id === selection[0]) : undefined

  return (
    <div className="sidebar-inner">
      {mode === 'template' && template ? <TemplateSettings template={template} /> : null}
      {mode === 'document' ? <DocumentInfo /> : null}

      {selectedFrame ? (
        <FrameProperties frame={selectedFrame} />
      ) : selection.length > 1 ? (
        <section className="panel-section">
          <h2>Pilihan</h2>
          <p className="hint">{selection.length} kotak dipilih.</p>
          <div className="button-row">
            <button type="button" onClick={duplicateSelected}>
              Duplikat
            </button>
            <button type="button" className="danger" onClick={deleteSelected}>
              Hapus
            </button>
          </div>
        </section>
      ) : (
        <section className="panel-section">
          <h2>Panduan</h2>
          <p className="hint">
            {mode === 'template'
              ? 'Pilih kotak untuk mengatur posisi dan ukuran presisi dalam cm. Semua ukuran mengikuti skala cetak 1:1.'
              : 'Pilih kotak untuk mengatur foto, atau tarik foto dari panel kiri ke kotak.'}
          </p>
        </section>
      )}
    </div>
  )
}

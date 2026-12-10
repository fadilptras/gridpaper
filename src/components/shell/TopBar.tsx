import { useAppStore } from '../../store/useAppStore'
import { exportCurrentProject } from '../../lib/exportActions'

export function TopBar() {
  const mode = useAppStore((state) => state.mode)
  const setMode = useAppStore((state) => state.setMode)
  const undo = useAppStore((state) => state.undo)
  const redo = useAppStore((state) => state.redo)
  const canUndo = useAppStore((state) => state.history.past.length > 0)
  const canRedo = useAppStore((state) => state.history.future.length > 0)
  const project = useAppStore((state) => state.project)
  const templates = useAppStore((state) => state.templates)
  const setPrintOpen = useAppStore((state) => state.setPrintOpen)
  const exporting = useAppStore((state) => state.exporting)

  const canPrint = Boolean(project) || templates.length > 0
  const canExport = Boolean(project) && (project?.frames.length ?? 0) > 0

  const ensureProject = () => {
    const state = useAppStore.getState()
    if (!state.project && state.templates.length > 0) {
      const templateId = state.activeTemplateId ?? state.templates[0].id
      state.createProjectFromTemplate(templateId)
    }
    return useAppStore.getState().project
  }

  const openPrint = () => {
    ensureProject()
    if (useAppStore.getState().project) {
      useAppStore.getState().setPrintOpen(true)
    }
  }

  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark">A4</span>
        <span className="brand-text">
          <strong>PhotoBooth</strong>
          <small>Susun foto, cetak presisi</small>
        </span>
      </div>

      <div className="mode-switch" role="tablist" aria-label="Mode">
        <button
          type="button"
          className={mode === 'template' ? 'active' : ''}
          onClick={() => setMode('template')}
        >
          Template
        </button>
        <button
          type="button"
          className={mode === 'document' ? 'active' : ''}
          onClick={() => setMode('document')}
        >
          Dokumen
        </button>
      </div>

      <div className="topbar-actions">
        <button
          type="button"
          className="ghost"
          onClick={undo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
        >
          ↶ Undo
        </button>
        <button
          type="button"
          className="ghost"
          onClick={redo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
        >
          ↷ Redo
        </button>
        <button
          type="button"
          className="ghost"
          onClick={() => void exportCurrentProject('docx')}
          disabled={!canExport || exporting !== null}
          title="Unduh halaman sebagai dokumen Word (.docx) — Shift+P"
        >
          {exporting === 'docx' ? 'Word…' : '⤓ Word'}
        </button>
        <button
          type="button"
          className="ghost"
          onClick={() => void exportCurrentProject('pdf')}
          disabled={!canExport || exporting !== null}
          title="Unduh halaman sebagai file PDF"
        >
          {exporting === 'pdf' ? 'PDF…' : '⤓ PDF'}
        </button>
        <button
          type="button"
          className="primary"
          onClick={openPrint}
          disabled={!canPrint}
          title="Buka pratinjau cetak"
        >
          Cetak
        </button>
      </div>
    </header>
  )
}

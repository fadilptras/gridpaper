import { useAppStore } from '../../store/useAppStore'
import { GRID_PRESETS } from '../../lib/geometry'

export function TemplateSidebar() {
  const templates = useAppStore((state) => state.templates)
  const activeTemplateId = useAppStore((state) => state.activeTemplateId)
  const createTemplate = useAppStore((state) => state.createTemplate)
  const setActiveTemplate = useAppStore((state) => state.setActiveTemplate)
  const duplicateTemplate = useAppStore((state) => state.duplicateTemplate)
  const deleteTemplate = useAppStore((state) => state.deleteTemplate)
  const applyGridPreset = useAppStore((state) => state.applyGridPreset)
  const addFrame = useAppStore((state) => state.addFrame)
  const hasActiveTemplate = Boolean(activeTemplateId)

  const removeTemplate = (id: string, name: string) => {
    if (window.confirm(`Hapus template "${name}"? Tindakan ini tidak bisa dibatalkan.`)) {
      deleteTemplate(id)
    }
  }

  return (
    <div className="sidebar-inner">
      <section className="panel-section">
        <div className="section-head">
          <h2>Template</h2>
          <button type="button" className="small" onClick={() => createTemplate()}>
            + Baru
          </button>
        </div>
        <ul className="template-list">
          {templates.map((template) => (
            <li
              key={template.id}
              className={template.id === activeTemplateId ? 'active' : ''}
            >
              <button
                type="button"
                className="template-item"
                onClick={() => setActiveTemplate(template.id)}
              >
                <span className="template-name">{template.name}</span>
                <span className="template-meta">
                  {template.orientation === 'portrait' ? 'Vertikal' : 'Horizontal'} ·{' '}
                  {template.frames.length} kotak
                </span>
              </button>
              <div className="template-actions">
                <button
                  type="button"
                  title="Duplikat template"
                  onClick={() => duplicateTemplate(template.id)}
                >
                  ⧉
                </button>
                <button
                  type="button"
                  title="Hapus template"
                  onClick={() => removeTemplate(template.id, template.name)}
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
        {templates.length === 0 ? (
          <p className="hint">Belum ada template. Klik “+ Baru” untuk mulai.</p>
        ) : null}
      </section>

      <section className="panel-section">
        <h2>Grid otomatis</h2>
        <div className="preset-grid">
          {GRID_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyGridPreset(preset.cols, preset.rows)}
              title={`Grid ${preset.label}`}
              disabled={!hasActiveTemplate}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <p className="hint">Grid baru akan mengganti semua kotak pada template aktif.</p>
      </section>

      <section className="panel-section">
        <h2>Kotak manual</h2>
        <button type="button" className="block" onClick={addFrame} disabled={!hasActiveTemplate}>
          + Tambah kotak
        </button>
        <p className="hint">
          Geser kotak untuk memindah, tarik sudut untuk mengubah ukuran, tombol bulat untuk
          memutar. Kotak otomatis menempel rapi (snap 1 mm).
        </p>
      </section>
    </div>
  )
}

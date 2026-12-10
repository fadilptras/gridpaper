import type { Template } from '../../types/models'
import { useAppStore } from '../../store/useAppStore'
import { cmToMm, mmToCm, pageSizeMm } from '../../lib/units'
import { NumberField } from '../common/NumberField'

export function TemplateSettings({ template }: { template: Template }) {
  const patchTemplate = useAppStore((state) => state.patchTemplate)
  const page = pageSizeMm(template.orientation)

  return (
    <section className="panel-section">
      <h2>Pengaturan template</h2>

      <label className="field">
        <span className="field-label">Nama</span>
        <span className="field-input">
          <input
            type="text"
            value={template.name}
            onChange={(event) => patchTemplate({ name: event.target.value })}
          />
        </span>
      </label>

      <label className="field">
        <span className="field-label">Orientasi</span>
        <span className="field-input">
          <select
            value={template.orientation}
            onChange={(event) =>
              patchTemplate({ orientation: event.target.value as Template['orientation'] })
            }
          >
            <option value="portrait">Vertikal (21 × 29,7 cm)</option>
            <option value="landscape">Horizontal (29,7 × 21 cm)</option>
          </select>
        </span>
      </label>

      <div className="field-row">
        <NumberField
          label="Margin"
          value={mmToCm(template.marginMm)}
          min={0}
          max={5}
          step={0.01}
          unit="cm"
          onCommit={(value) => patchTemplate({ marginMm: cmToMm(value) })}
        />
        <NumberField
          label="Jarak kotak"
          value={mmToCm(template.gapMm)}
          min={0}
          max={5}
          step={0.01}
          unit="cm"
          onCommit={(value) => patchTemplate({ gapMm: cmToMm(value) })}
        />
      </div>

      <p className="hint">
        Ukuran halaman A4: {mmToCm(page.w).toFixed(2)} × {mmToCm(page.h).toFixed(2)} cm (akurat
        1:1 saat cetak).
      </p>
    </section>
  )
}

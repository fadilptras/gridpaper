import type { FitMode, Frame } from '../../types/models'
import { useAppStore, usePageInfoState } from '../../store/useAppStore'
import { cmToMm, mmToCm, pageSizeMm } from '../../lib/units'
import { frameDpi } from '../../lib/dpi'
import { normalizeImageRotation } from '../../lib/geometry'
import { NumberField } from '../common/NumberField'

export function FrameProperties({ frame }: { frame: Frame }) {
  const updateFrame = useAppStore((state) => state.updateFrame)
  const deleteSelected = useAppStore((state) => state.deleteSelected)
  const duplicateSelected = useAppStore((state) => state.duplicateSelected)
  const rotateImage = useAppStore((state) => state.rotateImage)
  const snapshot = useAppStore((state) => state.snapshot)
  const images = useAppStore((state) => state.images)
  const { orientation } = usePageInfoState()
  const page = pageSizeMm(orientation)

  const image = frame.imageId ? images.find((item) => item.id === frame.imageId) : undefined
  const dpi = frameDpi(image, frame)
  const imageRotation = normalizeImageRotation(frame.imageRotation)

  const beginSlider = () => snapshot()

  return (
    <section className="panel-section">
      <div className="section-head">
        <h2>Kotak terpilih</h2>
        <span className={`badge${frame.imageId ? ' filled' : ''}`}>
          {frame.imageId ? 'Ada foto' : 'Kosong'}
        </span>
      </div>

      <div className="field-grid">
        <NumberField
          label="X"
          value={mmToCm(frame.xMm)}
          min={0}
          max={mmToCm(page.w)}
          step={0.01}
          unit="cm"
          onCommit={(value) => updateFrame(frame.id, { xMm: cmToMm(value) })}
        />
        <NumberField
          label="Y"
          value={mmToCm(frame.yMm)}
          min={0}
          max={mmToCm(page.h)}
          step={0.01}
          unit="cm"
          onCommit={(value) => updateFrame(frame.id, { yMm: cmToMm(value) })}
        />
        <NumberField
          label="Lebar"
          value={mmToCm(frame.wMm)}
          min={0.5}
          max={mmToCm(page.w)}
          step={0.01}
          unit="cm"
          onCommit={(value) => updateFrame(frame.id, { wMm: cmToMm(value) })}
        />
        <NumberField
          label="Tinggi"
          value={mmToCm(frame.hMm)}
          min={0.5}
          max={mmToCm(page.h)}
          step={0.01}
          unit="cm"
          onCommit={(value) => updateFrame(frame.id, { hMm: cmToMm(value) })}
        />
      </div>

      <div className="field-row">
        <NumberField
          label="Putar"
          value={frame.rotation}
          min={0}
          max={359}
          step={1}
          decimals={0}
          unit="°"
          onCommit={(value) => updateFrame(frame.id, { rotation: value })}
        />
        <label className="field">
          <span className="field-label">Foto</span>
          <span className="field-input">
            <select
              value={frame.fit}
              onChange={(event) =>
                updateFrame(frame.id, { fit: event.target.value as FitMode })
              }
            >
              <option value="cover">Penuhi (cover)</option>
              <option value="contain">Utuh (contain)</option>
            </select>
          </span>
        </label>
      </div>

      {image ? (
        <div className="image-adjust">
          <div className="rotate-row">
            <button
              type="button"
              className="small"
              onClick={() => rotateImage(frame.id, -90)}
            >
              ⟲ Putar kiri
            </button>
            <button
              type="button"
              className="small"
              onClick={() => rotateImage(frame.id, 90)}
            >
              Putar kanan ⟳
            </button>
            <span className="rotate-value">{imageRotation}°</span>
          </div>

          <div className="slider-field">
            <label>
              Zoom <b>{frame.zoom.toFixed(2)}×</b>
            </label>
            <input
              type="range"
              min={1}
              max={4}
              step={0.05}
              value={frame.zoom}
              onPointerDown={beginSlider}
              onChange={(event) =>
                updateFrame(frame.id, { zoom: Number(event.target.value) }, false)
              }
            />
          </div>
          <div className="slider-field">
            <label>
              Geser X <b>{frame.offsetX}%</b>
            </label>
            <input
              type="range"
              min={-50}
              max={50}
              step={1}
              value={frame.offsetX}
              onPointerDown={beginSlider}
              onChange={(event) =>
                updateFrame(frame.id, { offsetX: Number(event.target.value) }, false)
              }
            />
          </div>
          <div className="slider-field">
            <label>
              Geser Y <b>{frame.offsetY}%</b>
            </label>
            <input
              type="range"
              min={-50}
              max={50}
              step={1}
              value={frame.offsetY}
              onPointerDown={beginSlider}
              onChange={(event) =>
                updateFrame(frame.id, { offsetY: Number(event.target.value) }, false)
              }
            />
          </div>

          <div className={`dpi${dpi?.low ? ' low' : ''}`}>
            Resolusi cetak: <strong>{dpi?.effective ?? 0} DPI</strong>
            {dpi?.low ? ' — foto bisa pecah saat dicetak' : ''}
          </div>

          <div className="button-row">
            <button
              type="button"
              className="small"
              onClick={() =>
                updateFrame(frame.id, {
                  zoom: 1,
                  offsetX: 0,
                  offsetY: 0,
                  imageRotation: 0
                })
              }
            >
              Reset foto
            </button>
            <button
              type="button"
              className="small"
              onClick={() =>
                updateFrame(frame.id, {
                  imageId: undefined,
                  zoom: 1,
                  offsetX: 0,
                  offsetY: 0,
                  imageRotation: 0
                })
              }
            >
              Lepas foto
            </button>
          </div>
        </div>
      ) : (
        <p className="hint">Tarik foto ke kotak ini, atau pilih kotak lalu klik foto di panel kiri.</p>
      )}

      <div className="button-row">
        <button type="button" onClick={duplicateSelected}>
          Duplikat
        </button>
        <button type="button" className="danger" onClick={deleteSelected}>
          Hapus
        </button>
      </div>
    </section>
  )
}

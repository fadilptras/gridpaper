import { useRef } from 'react'
import type { DragEvent } from 'react'
import { useAppStore, usePageInfoState } from '../../store/useAppStore'

export function DocumentSidebar() {
  const templates = useAppStore((state) => state.templates)
  const project = useAppStore((state) => state.project)
  const images = useAppStore((state) => state.images)
  const selection = useAppStore((state) => state.selection)
  const createProjectFromTemplate = useAppStore((state) => state.createProjectFromTemplate)
  const addImages = useAppStore((state) => state.addImages)
  const autoFillImages = useAppStore((state) => state.autoFillImages)
  const removeImage = useAppStore((state) => state.removeImage)
  const assignImage = useAppStore((state) => state.assignImage)
  const notify = useAppStore((state) => state.notify)
  const { frames } = usePageInfoState()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const useTemplate = (id: string, name: string) => {
    const hasPhotos = Boolean(project?.frames.some((frame) => frame.imageId))
    if (
      hasPhotos &&
      !window.confirm(
        `Ganti dokumen dengan layout "${name}"? Foto yang sudah dipasang akan dilepas.`
      )
    ) {
      return
    }
    createProjectFromTemplate(id)
  }

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    const metas = await addImages(Array.from(files))
    if (metas.length > 0) autoFillImages()
  }

  const handleThumbClick = (imageId: string) => {
    const target = selection[0]
    if (selection.length === 1 && frames.some((frame) => frame.id === target)) {
      assignImage(target, imageId)
    } else {
      notify('Pilih satu kotak dulu, lalu klik foto untuk memasangnya.')
    }
  }

  const handleDragStart = (event: DragEvent<HTMLDivElement>, imageId: string) => {
    event.dataTransfer.setData('application/x-pb-image', imageId)
    event.dataTransfer.effectAllowed = 'copy'
  }

  const confirmRemove = (imageId: string, name: string) => {
    if (window.confirm(`Hapus foto "${name}" dari library?`)) {
      removeImage(imageId)
    }
  }

  return (
    <div className="sidebar-inner">
      <section className="panel-section">
        <h2>Layout A4</h2>
        {project ? (
          <div className="current-layout">
            <span>Dokumen aktif</span>
            <strong>{project.templateName}</strong>
            <small>
              {project.orientation === 'portrait' ? 'Vertikal' : 'Horizontal'} ·{' '}
              {project.frames.length} kotak ·{' '}
              {project.frames.filter((frame) => frame.imageId).length} terisi
            </small>
          </div>
        ) : (
          <p className="hint">Pilih salah satu template di bawah untuk membuat dokumen.</p>
        )}

        <div className="layout-list">
          {templates.map((template) => (
            <div
              key={template.id}
              className={`layout-item${project?.templateId === template.id ? ' active' : ''}`}
            >
              <div>
                <strong>{template.name}</strong>
                <span>
                  {template.orientation === 'portrait' ? 'Vertikal' : 'Horizontal'} ·{' '}
                  {template.frames.length} kotak
                </span>
              </div>
              <button
                type="button"
                className="small"
                onClick={() => useTemplate(template.id, template.name)}
              >
                {project?.templateId === template.id ? 'Muat ulang' : 'Pakai'}
              </button>
            </div>
          ))}
          {templates.length === 0 ? (
            <p className="hint">Belum ada template. Buat dulu di mode Template.</p>
          ) : null}
        </div>
      </section>

      <section className="panel-section">
        <div className="section-head">
          <h2>Foto</h2>
          <button type="button" className="small" onClick={() => fileInputRef.current?.click()}>
            + Tambah
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          style={{ display: 'none' }}
          onChange={(event) => {
            void handleFiles(event.target.files)
            event.target.value = ''
          }}
        />
        <button
          type="button"
          className="block"
          onClick={autoFillImages}
          disabled={!project}
          title="Isi semua kotak kosong dengan foto yang belum terpakai"
        >
          Auto isi slot kosong
        </button>

        <div className="thumbs">
          {images.map((image) => (
            <div
              key={image.id}
              className="thumb"
              draggable
              role="button"
              tabIndex={0}
              title={`${image.name}\n${image.width} × ${image.height} px`}
              onDragStart={(event) => handleDragStart(event, image.id)}
              onClick={() => handleThumbClick(image.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') handleThumbClick(image.id)
              }}
            >
              <img src={image.thumb} alt={image.name} draggable={false} />
              <span className="thumb-dim">
                {image.width}×{image.height}
              </span>
              <button
                type="button"
                className="thumb-remove"
                title="Hapus foto"
                onClick={(event) => {
                  event.stopPropagation()
                  confirmRemove(image.id, image.name)
                }}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        {images.length === 0 ? (
          <p className="hint">
            Tarik file gambar ke kertas, atau klik “+ Tambah”. Foto baru otomatis mengisi slot
            kosong.
          </p>
        ) : (
          <p className="hint">
            Klik kotak dulu lalu klik foto untuk memasang, atau tarik foto langsung ke kotak.
          </p>
        )}
      </section>
    </div>
  )
}

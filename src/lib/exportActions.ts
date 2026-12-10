import { useAppStore } from '../store/useAppStore'
import { exportProjectToPdf } from './pdfExport'
import { exportProjectToDocx } from './docxExport'

export type ExportKind = 'pdf' | 'docx'

export async function exportCurrentProject(kind: ExportKind): Promise<void> {
  const state = useAppStore.getState()
  if (state.exporting) return

  let project = state.project
  if (!project && state.templates.length > 0) {
    state.createProjectFromTemplate(state.activeTemplateId ?? state.templates[0].id)
    project = useAppStore.getState().project
  }
  if (!project) {
    state.notify('Belum ada halaman untuk diekspor')
    return
  }

  state.setExporting(kind)
  try {
    const current = useAppStore.getState()
    const target = current.project ?? project
    if (kind === 'pdf') {
      await exportProjectToPdf(target, current.imageUrls)
    } else {
      await exportProjectToDocx(target, current.imageUrls)
    }
    useAppStore
      .getState()
      .notify(kind === 'pdf' ? 'PDF berhasil dibuat' : 'Dokumen Word berhasil dibuat')
  } catch {
    useAppStore
      .getState()
      .notify(kind === 'pdf' ? 'Gagal membuat PDF' : 'Gagal membuat dokumen Word')
  } finally {
    useAppStore.getState().setExporting(null)
  }
}

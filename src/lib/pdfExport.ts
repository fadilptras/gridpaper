import type { Project } from '../types/models'
import { renderFrameJpeg } from './frameRender'

function pdfFileName(project: Project): string {
  const base = (project.templateName || 'photobooth')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .slice(0, 40)
  const date = new Date().toISOString().slice(0, 10)
  return `${base || 'photobooth'}-${date}.pdf`
}

export async function exportProjectToPdf(
  project: Project,
  imageUrls: Record<string, string>
): Promise<void> {
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({
    orientation: project.orientation,
    unit: 'mm',
    format: 'a4',
    compress: true
  })

  for (const frame of project.frames) {
    const url = frame.imageId ? imageUrls[frame.imageId] : undefined
    if (!url) continue
    const data = await renderFrameJpeg(frame, url)
    if (!data) continue
    pdf.addImage(data, 'JPEG', frame.xMm, frame.yMm, frame.wMm, frame.hMm, undefined, 'FAST')
  }

  pdf.save(pdfFileName(project))
}

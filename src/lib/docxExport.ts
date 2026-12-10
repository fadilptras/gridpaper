import type { Project } from '../types/models'
import { renderFrameJpeg } from './frameRender'

const EMU_PER_MM = 36000
const PX_PER_MM = 96 / 25.4

function sanitizeName(project: Project): string {
  const base = (project.templateName || 'photobooth')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .slice(0, 40)
  const date = new Date().toISOString().slice(0, 10)
  return `${base || 'photobooth'}-${date}`
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export async function exportProjectToDocx(
  project: Project,
  imageUrls: Record<string, string>
): Promise<void> {
  const {
    Document,
    ImageRun,
    LineRuleType,
    PageOrientation,
    Packer,
    Paragraph,
    TextWrappingType,
    HorizontalPositionRelativeFrom,
    VerticalPositionRelativeFrom
  } = await import('docx')

  const images: InstanceType<typeof ImageRun>[] = []
  for (const frame of project.frames) {
    const url = frame.imageId ? imageUrls[frame.imageId] : undefined
    if (!url) continue
    const data = await renderFrameJpeg(frame, url)
    if (!data) continue
    images.push(
      new ImageRun({
        type: 'jpg',
        data,
        transformation: {
          width: Math.max(1, frame.wMm * PX_PER_MM),
          height: Math.max(1, frame.hMm * PX_PER_MM)
        },
        floating: {
          horizontalPosition: {
            relative: HorizontalPositionRelativeFrom.PAGE,
            offset: Math.round(frame.xMm * EMU_PER_MM)
          },
          verticalPosition: {
            relative: VerticalPositionRelativeFrom.PAGE,
            offset: Math.round(frame.yMm * EMU_PER_MM)
          },
          wrap: { type: TextWrappingType.NONE },
          allowOverlap: true,
          behindDocument: true
        }
      })
    )
  }

  const portrait = project.orientation === 'portrait'
  const document = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: portrait ? 11906 : 16838,
              height: portrait ? 16838 : 11906,
              orientation: portrait ? PageOrientation.PORTRAIT : PageOrientation.LANDSCAPE
            },
            margin: {
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              header: 0,
              footer: 0,
              gutter: 0
            }
          }
        },
        children: [
          new Paragraph({
            children: images,
            spacing: { before: 0, after: 0, line: 1, lineRule: LineRuleType.EXACT }
          })
        ]
      }
    ]
  })

  const blob = await Packer.toBlob(document)
  downloadBlob(blob, `${sanitizeName(project)}.docx`)
}

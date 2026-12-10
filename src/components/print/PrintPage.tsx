import type { Project } from '../../types/models'
import { pageSizeMm } from '../../lib/units'
import { FrameImage } from '../canvas/FrameImage'

interface PrintPageProps {
  project: Project
  imageUrls: Record<string, string>
  preview?: boolean
}

export function PrintPage({ project, imageUrls, preview }: PrintPageProps) {
  const page = pageSizeMm(project.orientation)

  return (
    <div
      className="print-page"
      style={{
        width: `${page.w}mm`,
        height: `${page.h}mm`,
        position: 'relative',
        overflow: 'hidden',
        background: '#ffffff'
      }}
    >
      {project.frames.map((frame) => {
        const url = frame.imageId ? imageUrls[frame.imageId] : undefined
        return (
          <div
            key={frame.id}
            style={{
              position: 'absolute',
              left: `${frame.xMm}mm`,
              top: `${frame.yMm}mm`,
              width: `${frame.wMm}mm`,
              height: `${frame.hMm}mm`,
              overflow: 'hidden',
              transform: frame.rotation ? `rotate(${frame.rotation}deg)` : undefined
            }}
          >
            {url ? (
              <FrameImage frame={frame} src={url} />
            ) : preview ? (
              <div className="print-empty" />
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

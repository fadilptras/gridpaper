import { useAppStore } from '../../store/useAppStore'
import { PrintPage } from './PrintPage'

export function PrintLayer() {
  const project = useAppStore((state) => state.project)
  const imageUrls = useAppStore((state) => state.imageUrls)

  if (!project) return null

  return (
    <div className="print-root">
      <PrintPage project={project} imageUrls={imageUrls} />
    </div>
  )
}

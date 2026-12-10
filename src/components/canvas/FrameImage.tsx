import type { CSSProperties } from 'react'
import type { Frame } from '../../types/models'
import { normalizeImageRotation } from '../../lib/geometry'

interface FrameImageProps {
  frame: Frame
  src: string
}

export function FrameImage({ frame, src }: FrameImageProps) {
  const rotation = normalizeImageRotation(frame.imageRotation)
  const quarterTurn = rotation === 90 || rotation === 270

  const style: CSSProperties = {
    position: 'absolute',
    objectFit: frame.fit,
    width: `${quarterTurn ? frame.hMm : frame.wMm}mm`,
    height: `${quarterTurn ? frame.wMm : frame.hMm}mm`,
    left: '50%',
    top: '50%',
    transformOrigin: 'center center',
    transform: `translate(-50%, -50%) translate(${frame.offsetX}%, ${frame.offsetY}%) rotate(${rotation}deg) scale(${frame.zoom})`
  }

  return <img className="frame-image" src={src} alt="" draggable={false} style={style} />
}

import { useEffect } from 'react'
import { getCurrentFrames, getPageInfo, useAppStore } from '../store/useAppStore'
import { clamp, pageSizeMm } from '../lib/units'
import { exportCurrentProject } from '../lib/exportActions'

export function useShortcuts() {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target) {
        const tag = target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
          return
        }
      }

      const store = useAppStore.getState()
      const key = event.key.toLowerCase()

      if ((event.ctrlKey || event.metaKey) && key === 'z') {
        event.preventDefault()
        if (event.shiftKey) store.redo()
        else store.undo()
        return
      }
      if ((event.ctrlKey || event.metaKey) && key === 'y') {
        event.preventDefault()
        store.redo()
        return
      }
      if ((event.ctrlKey || event.metaKey) && key === 'd') {
        event.preventDefault()
        store.duplicateSelected()
        return
      }
      if (event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey && key === 'p') {
        event.preventDefault()
        void exportCurrentProject('docx')
        return
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (store.selection.length > 0) {
          event.preventDefault()
          store.deleteSelected()
        }
        return
      }
      if (event.key === 'Escape') {
        store.clearSelection()
        return
      }
      if (event.key.startsWith('Arrow') && store.selection.length === 1) {
        const frame = getCurrentFrames(store).find((item) => item.id === store.selection[0])
        if (!frame) return
        event.preventDefault()
        const step = event.shiftKey ? 10 : 1
        let dx = 0
        let dy = 0
        if (event.key === 'ArrowLeft') dx = -step
        if (event.key === 'ArrowRight') dx = step
        if (event.key === 'ArrowUp') dy = -step
        if (event.key === 'ArrowDown') dy = step
        const pageSize = pageSizeMm(getPageInfo(store).orientation)
        const xMm = clamp(frame.xMm + dx, 0, Math.max(0, pageSize.w - frame.wMm))
        const yMm = clamp(frame.yMm + dy, 0, Math.max(0, pageSize.h - frame.hMm))
        store.updateFrame(frame.id, { xMm, yMm })
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])
}

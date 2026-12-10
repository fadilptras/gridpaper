import { useEffect, useRef } from 'react'
import { TopBar } from './components/shell/TopBar'
import { TemplateSidebar } from './components/template/TemplateSidebar'
import { DocumentSidebar } from './components/document/DocumentSidebar'
import { PageSurface } from './components/canvas/PageSurface'
import { ZoomBar } from './components/canvas/ZoomBar'
import { PropertiesPanel } from './components/shell/PropertiesPanel'
import { PrintPreview } from './components/print/PrintPreview'
import { PrintLayer } from './components/print/PrintLayer'
import { useAppStore } from './store/useAppStore'
import { useShortcuts } from './hooks/useShortcuts'

export default function App() {
  const mode = useAppStore((state) => state.mode)
  const templates = useAppStore((state) => state.templates)
  const activeTemplateId = useAppStore((state) => state.activeTemplateId)
  const project = useAppStore((state) => state.project)
  const printOpen = useAppStore((state) => state.printOpen)
  const toast = useAppStore((state) => state.toast)
  const clearToast = useAppStore((state) => state.clearToast)
  const createTemplate = useAppStore((state) => state.createTemplate)
  const hydrateImageUrls = useAppStore((state) => state.hydrateImageUrls)

  const seeded = useRef(false)

  useShortcuts()

  useEffect(() => {
    void hydrateImageUrls()
  }, [hydrateImageUrls])

  useEffect(() => {
    if (seeded.current) return
    seeded.current = true
    if (useAppStore.getState().templates.length === 0) {
      createTemplate('Layout Foto')
    }
  }, [createTemplate])

  useEffect(() => {
    if (mode !== 'template') return
    if (activeTemplateId) return
    const state = useAppStore.getState()
    if (state.templates.length > 0) {
      state.setActiveTemplate(state.templates[0].id)
    }
  }, [mode, activeTemplateId, templates])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => clearToast(), 3500)
    return () => window.clearTimeout(timer)
  }, [toast, clearToast])

  const activeTemplate = templates.find((template) => template.id === activeTemplateId)
  const printOrientation = project?.orientation ?? activeTemplate?.orientation ?? 'portrait'

  return (
    <>
      <style>{`@page { size: A4 ${printOrientation}; margin: 0; }`}</style>

      <div className="app-shell">
        <TopBar />
        <div className="workspace">
          <aside className="sidebar sidebar-left">
            {mode === 'template' ? <TemplateSidebar /> : <DocumentSidebar />}
          </aside>
          <main className="stage">
            <PageSurface />
            <ZoomBar />
          </main>
          <aside className="sidebar sidebar-right">
            <PropertiesPanel />
          </aside>
        </div>

        {printOpen ? <PrintPreview /> : null}

        {toast ? (
          <div className="toast" key={toast.id} onClick={clearToast}>
            {toast.message}
          </div>
        ) : null}
      </div>

      <PrintLayer />
    </>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { ConfigProvider } from 'antd'
import { PdfWorkspace } from './components/PdfWorkspace'
import { ToolPanel } from './components/ToolPanel'
import { useAnnotations, usePreviewMetrics } from './hooks/useAnnotations'
import { useObjectUrl } from './hooks/useObjectUrl'
import { usePdfDocument } from './hooks/usePdfDocument'
import { useTimesNewRoman } from './hooks/useTimesNewRoman'
import {
  createEditedPdf,
  createPdfObjectUrl,
  printPdfUrl,
} from './lib/pdfExport'
import {
  createPdfastBlob,
  downloadBlob,
  pdfastFileName,
  readPdfastFile,
} from './lib/pdfast'
import { readImageFile } from './lib/images'
import type { Annotation, FontVariant, ImageDraft, ToolMode } from './types/pdf'
import './App.scss'

const defaultText = 'PiDeFast text'

function App() {
  const [mode, setMode] = useState<ToolMode>('text')
  const [text, setText] = useState(defaultText)
  const [textWidth, setTextWidth] = useState(240)
  const [fontSize, setFontSize] = useState(18)
  const [fontVariant, setFontVariant] = useState<FontVariant>('regular')
  const [textColor, setTextColor] = useState('#111827')
  const [imageDraft, setImageDraft] = useState<ImageDraft>(null)
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null)
  const [status, setStatus] = useState('Upload a PDF to begin.')

  const {
    pdfName,
    pdfBytes,
    pdfUrl,
    pageSizes,
    pageNumber,
    currentPageSize,
    loadPdfFile,
    handleDocumentLoad,
    goToPreviousPage,
    goToNextPage,
  } = usePdfDocument()
  const { fontBytes } = useTimesNewRoman()
  const { objectUrl: editedPdfUrl, replaceObjectUrl } = useObjectUrl()
  const {
    annotations,
    clearAnnotations,
    replaceAnnotations,
    removeAnnotation,
    getCurrentPageAnnotations,
    placeText,
    placeImage,
    moveAnnotation,
    updateTextAnnotation,
    duplicateAnnotation,
    nudgeAnnotation,
    resizeImageAnnotation,
  } = useAnnotations()
  const { pageWidth, pageHeight, previewWidth, previewHeight } =
    usePreviewMetrics(currentPageSize)

  const pageAnnotations = useMemo(
    () => getCurrentPageAnnotations(pageNumber),
    [getCurrentPageAnnotations, pageNumber],
  )
  const selectedAnnotation = useMemo(
    () =>
      annotations.find(
        (annotation) =>
          annotation.id === selectedAnnotationId &&
          annotation.pageNumber === pageNumber,
      ) ?? null,
    [annotations, pageNumber, selectedAnnotationId],
  )

  const canCreateOutput = Boolean(pdfBytes && fontBytes)
  const canUseEditSession = Boolean(pdfBytes)

  useEffect(() => {
    const handleKeyboardShortcut = (event: KeyboardEvent) => {
      const target = event.target

      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable)
      ) {
        return
      }

      if (!selectedAnnotation || !currentPageSize) {
        return
      }

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'd') {
        event.preventDefault()

        const duplicateId = duplicateAnnotation(selectedAnnotation)

        setSelectedAnnotationId(duplicateId)
        replaceObjectUrl(null)
        setStatus('Selected overlay duplicated.')

        return
      }

      const step = event.shiftKey ? 10 : 1
      const deltas: Record<string, { x: number; y: number }> = {
        ArrowUp: { x: 0, y: -step },
        ArrowDown: { x: 0, y: step },
        ArrowLeft: { x: -step, y: 0 },
        ArrowRight: { x: step, y: 0 },
      }
      const delta = deltas[event.key]

      if (delta) {
        event.preventDefault()
        nudgeAnnotation(selectedAnnotationId, delta)
        replaceObjectUrl(null)
        setStatus(`Selected overlay moved ${step} pt.`)
      }
    }

    window.addEventListener('keydown', handleKeyboardShortcut)

    return () => {
      window.removeEventListener('keydown', handleKeyboardShortcut)
    }
  }, [
    currentPageSize,
    duplicateAnnotation,
    nudgeAnnotation,
    replaceObjectUrl,
    selectedAnnotation,
    selectedAnnotationId,
  ])

  const handlePdfUpload = async (file: File | null) => {
    const message = await loadPdfFile(file)

    if (!message) {
      return
    }

    if (!message.startsWith('Choose')) {
      clearAnnotations()
      setSelectedAnnotationId(null)
      replaceObjectUrl(null)
    }

    setStatus(message)
  }

  const handleImageUpload = async (file: File | null) => {
    if (!file) {
      return
    }

    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      setStatus('Choose a PNG or JPG image.')
      return
    }

    setImageDraft(await readImageFile(file))
    setMode('image')
    setStatus(`${file.name} ready. Click the page to place it.`)
  }

  const handlePlaceAnnotation = (point: { x: number; y: number }) => {
    if (!currentPageSize) {
      return
    }

    if (mode === 'move') {
      setStatus('Drag an existing overlay to move it.')
      return
    }

    const message =
      mode === 'text'
        ? placeText(pageNumber, point, {
            text,
            width: textWidth,
            fontSize,
            color: textColor,
            variant: fontVariant,
          })
        : placeImage(pageNumber, point, imageDraft, currentPageSize)

    replaceObjectUrl(null)
    setSelectedAnnotationId(message.annotationId)
    if (message.annotationId) {
      setMode('move')
    }
    setStatus(message.message)
  }

  const handleMoveAnnotation = (id: string, point: { x: number; y: number }) => {
    if (!currentPageSize) {
      return
    }

    moveAnnotation(id, point)
    replaceObjectUrl(null)
    setStatus('Overlay moved.')
  }

  const handleSelectAnnotation = (annotation: Annotation) => {
    setSelectedAnnotationId(annotation.id)
    setStatus(
      annotation.type === 'text'
        ? 'Text overlay selected.'
        : 'Image overlay selected.',
    )
  }

  const handleClearSelection = () => {
    setSelectedAnnotationId(null)
    setStatus('Selection cleared.')
  }

  const handleSelectedTextChange = (
    updates: Parameters<typeof updateTextAnnotation>[1],
  ) => {
    if (!selectedAnnotation || selectedAnnotation.type !== 'text') {
      return
    }

    updateTextAnnotation(selectedAnnotation.id, updates)
    replaceObjectUrl(null)
  }

  const handleSelectedImageResize = (
    dimension: 'width' | 'height',
    value: number,
  ) => {
    if (
      !selectedAnnotation ||
      selectedAnnotation.type !== 'image' ||
      !currentPageSize
    ) {
      return
    }

    const aspectRatio = selectedAnnotation.width / selectedAnnotation.height
    const size =
      dimension === 'width'
        ? {
            width: value,
            height: value / aspectRatio,
          }
        : {
            width: value * aspectRatio,
            height: value,
          }

    resizeImageAnnotation(selectedAnnotation.id, size)
    replaceObjectUrl(null)
  }

  const exportPdf = async () => {
    if (!pdfBytes || !fontBytes) {
      setStatus('Upload a PDF and wait for Times New Roman to load.')
      return
    }

    try {
      const bytes = await createEditedPdf(pdfBytes, fontBytes, annotations)
      replaceObjectUrl(createPdfObjectUrl(bytes))
      setStatus('Edited PDF is ready.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not export PDF.')
    }
  }

  const printPdf = async () => {
    if (!pdfBytes || !fontBytes) {
      setStatus('Upload a PDF and wait for Times New Roman to load.')
      return
    }

    try {
      const bytes = await createEditedPdf(pdfBytes, fontBytes, annotations)
      printPdfUrl(createPdfObjectUrl(bytes))
      setStatus('Print dialog prepared from the edited PDF.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not print PDF.')
    }
  }

  const saveEdits = async () => {
    const blob = await createPdfastBlob(pdfName, annotations)

    downloadBlob(blob, pdfastFileName(pdfName))
    setStatus('Edits saved as a .pdfast file.')
  }

  const loadEdits = async (file: File | null) => {
    if (!file) {
      return
    }

    if (!pdfBytes) {
      setStatus('Upload the PDF before loading a .pdfast edits file.')
      return
    }

    try {
      replaceAnnotations(await readPdfastFile(file))
      setSelectedAnnotationId(null)
      replaceObjectUrl(null)
      setStatus(`${file.name} loaded.`)
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : 'Could not load edits file.',
      )
    }
  }

  const handleRemoveAnnotation = (id: string) => {
    removeAnnotation(id)
    if (selectedAnnotationId === id) {
      setSelectedAnnotationId(null)
    }
    replaceObjectUrl(null)
  }

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#1f7a5c',
          borderRadius: 6,
          fontFamily: "Inter, ui-sans-serif, system-ui, 'Segoe UI', Roboto, sans-serif",
        },
      }}
    >
      <main className="app-shell">
        <ToolPanel
          pdfName={pdfName}
          mode={mode}
          text={text}
          textWidth={textWidth}
          fontSize={fontSize}
          fontVariant={fontVariant}
          textColor={textColor}
          imageDraft={imageDraft}
          selectedAnnotation={selectedAnnotation}
          editedPdfUrl={editedPdfUrl}
          status={status}
          canCreateOutput={canCreateOutput}
          canUseEditSession={canUseEditSession}
          onModeChange={setMode}
          onPdfUpload={handlePdfUpload}
          onTextChange={setText}
          onTextWidthChange={setTextWidth}
          onFontSizeChange={setFontSize}
          onFontVariantChange={setFontVariant}
          onTextColorChange={setTextColor}
          onSelectedTextChange={handleSelectedTextChange}
          onSelectedImageResize={handleSelectedImageResize}
          onImageUpload={handleImageUpload}
          onExport={exportPdf}
          onPrint={printPdf}
          onSaveEdits={saveEdits}
          onLoadEdits={loadEdits}
        />
        <PdfWorkspace
          mode={mode}
          pdfName={pdfName}
          pdfBytes={pdfBytes}
          pdfUrl={pdfUrl}
          pageNumber={pageNumber}
          pageCount={pageSizes.length}
          currentPageSize={currentPageSize}
          pageAnnotations={pageAnnotations}
          annotations={annotations}
          pageWidth={pageWidth}
          pageHeight={pageHeight}
          previewWidth={previewWidth}
          previewHeight={previewHeight}
          onDocumentLoad={handleDocumentLoad}
          onPlaceAnnotation={handlePlaceAnnotation}
          onMoveAnnotation={handleMoveAnnotation}
          onSelectAnnotation={handleSelectAnnotation}
          onClearSelection={handleClearSelection}
          selectedAnnotationId={selectedAnnotationId}
          onPreviousPage={goToPreviousPage}
          onNextPage={goToNextPage}
          onRemoveAnnotation={handleRemoveAnnotation}
        />
      </main>
    </ConfigProvider>
  )
}

export default App

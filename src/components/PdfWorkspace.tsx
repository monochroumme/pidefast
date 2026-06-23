import type { MouseEvent } from 'react'
import { Button, Empty, Flex, Typography } from 'antd'
import { Document, Page } from 'react-pdf'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import '../lib/pdfWorker'
import type { Annotation, PageSize, PdfDocumentProxy, ToolMode } from '../types/pdf'
import { AnnotationList } from './AnnotationList'
import { AnnotationOverlay } from './AnnotationOverlay'
import './PdfWorkspace.scss'

const { Text, Title } = Typography

type PdfWorkspaceProps = {
  mode: ToolMode
  pdfName: string
  pdfBytes: Uint8Array | null
  pdfUrl: string | null
  pageNumber: number
  pageCount: number
  currentPageSize: PageSize | undefined
  pageAnnotations: Annotation[]
  annotations: Annotation[]
  pageWidth: number
  pageHeight: number
  previewWidth: number
  previewHeight: number
  selectedAnnotationId: string | null
  onDocumentLoad: (pdf: PdfDocumentProxy) => void
  onPlaceAnnotation: (point: { x: number; y: number }) => void
  onMoveAnnotation: (id: string, point: { x: number; y: number }) => void
  onSelectAnnotation: (annotation: Annotation) => void
  onClearSelection: () => void
  onPreviousPage: () => void
  onNextPage: () => void
  onRemoveAnnotation: (id: string) => void
}

export function PdfWorkspace({
  mode,
  pdfName,
  pdfBytes,
  pdfUrl,
  pageNumber,
  pageCount,
  currentPageSize,
  pageAnnotations,
  annotations,
  pageWidth,
  pageHeight,
  previewWidth,
  previewHeight,
  selectedAnnotationId,
  onDocumentLoad,
  onPlaceAnnotation,
  onMoveAnnotation,
  onSelectAnnotation,
  onClearSelection,
  onPreviousPage,
  onNextPage,
  onRemoveAnnotation,
}: PdfWorkspaceProps) {
  const placeAnnotation = (event: MouseEvent<HTMLDivElement>) => {
    if (!currentPageSize || !pdfBytes) {
      return
    }

    if (mode === 'move') {
      return
    }

    const bounds = event.currentTarget.getBoundingClientRect()

    onPlaceAnnotation({
      x: ((event.clientX - bounds.left) / bounds.width) * pageWidth,
      y: ((event.clientY - bounds.top) / bounds.height) * pageHeight,
    })
  }

  return (
    <section className="workspace" aria-label="PDF preview">
      <header className="workspace__header">
        <div>
          <Title level={2}>{pdfName || 'No document loaded'}</Title>
          <Text type="secondary">
            {mode === 'move'
              ? 'Drag an existing overlay to move it.'
              : 'Click the rendered page to place the selected overlay.'}
          </Text>
        </div>
        <Flex className="pager" align="center" gap={8}>
          <Button
            disabled={pageNumber <= 1}
            onClick={onPreviousPage}
            aria-label="Previous page"
          >
            &lt;
          </Button>
          <span>
            {pageNumber} / {pageCount || 1}
          </span>
          <Button
            disabled={!pageCount || pageNumber >= pageCount}
            onClick={onNextPage}
            aria-label="Next page"
          >
            &gt;
          </Button>
        </Flex>
      </header>

      <div className="document-strip">
        {pdfBytes && pdfUrl ? (
          <div
            className={`page-stage ${mode === 'move' ? 'is-move-mode' : ''}`}
            onClick={placeAnnotation}
            style={{ width: previewWidth, minHeight: previewHeight || 640 }}
          >
            <Document file={pdfUrl} onLoadSuccess={onDocumentLoad}>
              <Page
                pageNumber={pageNumber}
                width={previewWidth}
                renderAnnotationLayer
                renderTextLayer
              />
            </Document>
            <AnnotationOverlay
              mode={mode}
              annotations={pageAnnotations}
              pageWidth={pageWidth}
              pageHeight={pageHeight}
              previewWidth={previewWidth}
              previewHeight={previewHeight}
              selectedAnnotationId={selectedAnnotationId}
              onMoveAnnotation={onMoveAnnotation}
              onSelectAnnotation={onSelectAnnotation}
              onClearSelection={onClearSelection}
            />
          </div>
        ) : (
          <div className="empty-state">
            <Empty
              description="Upload a PDF to render it locally, then export a new PDF with overlays."
            />
          </div>
        )}
      </div>

      <AnnotationList annotations={annotations} onRemove={onRemoveAnnotation} />
    </section>
  )
}

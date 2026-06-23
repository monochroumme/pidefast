import { useRef, useState, type PointerEvent } from 'react'
import type { Annotation, ToolMode } from '../types/pdf'
import { imageBytesToDataUrl } from '../lib/images'
import './AnnotationOverlay.scss'

type AnnotationOverlayProps = {
  mode: ToolMode
  annotations: Annotation[]
  pageWidth: number
  pageHeight: number
  previewWidth: number
  previewHeight: number
  selectedAnnotationId: string | null
  onMoveAnnotation: (id: string, point: { x: number; y: number }) => void
  onSelectAnnotation: (annotation: Annotation) => void
  onClearSelection: () => void
}

export function AnnotationOverlay({
  mode,
  annotations,
  pageWidth,
  pageHeight,
  previewWidth,
  previewHeight,
  selectedAnnotationId,
  onMoveAnnotation,
  onSelectAnnotation,
  onClearSelection,
}: AnnotationOverlayProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null)
  const [dragState, setDragState] = useState<{
    id: string
    offsetX: number
    offsetY: number
  } | null>(null)

  const getPagePoint = (event: PointerEvent) => {
    const bounds = overlayRef.current?.getBoundingClientRect()

    if (!bounds) {
      return null
    }

    return {
      x: ((event.clientX - bounds.left) / bounds.width) * pageWidth,
      y: ((event.clientY - bounds.top) / bounds.height) * pageHeight,
    }
  }

  return (
    <div
      className={`annotation-overlay ${mode === 'move' ? 'is-move-mode' : ''}`}
      ref={overlayRef}
      onPointerDown={(event) => {
        if (mode === 'move' && event.target === event.currentTarget) {
          onClearSelection()
        }
      }}
      onPointerMove={(event) => {
        if (!dragState) {
          return
        }

        const pagePoint = getPagePoint(event)

        if (pagePoint) {
          onMoveAnnotation(dragState.id, {
            x: pagePoint.x - dragState.offsetX,
            y: pagePoint.y - dragState.offsetY,
          })
        }
      }}
      onPointerUp={() => setDragState(null)}
      onPointerCancel={() => setDragState(null)}
    >
      {annotations.map((annotation) => {
        const left = (annotation.x / pageWidth) * previewWidth
        const top = (annotation.y / pageHeight) * previewHeight
        const isSelected = annotation.id === selectedAnnotationId

        if (annotation.type === 'text') {
          return (
            <span
              className={`annotation-overlay__text ${
                isSelected ? 'is-selected' : ''
              }`}
              key={annotation.id}
              onPointerDown={(event) => {
                event.stopPropagation()
                onSelectAnnotation(annotation)

                if (mode !== 'move') {
                  return
                }

                const pagePoint = getPagePoint(event)

                if (!pagePoint) {
                  return
                }

                overlayRef.current?.setPointerCapture(event.pointerId)
                setDragState({
                  id: annotation.id,
                  offsetX: pagePoint.x - annotation.x,
                  offsetY: pagePoint.y - annotation.y,
                })
              }}
              onClick={(event) => {
                event.stopPropagation()
                onSelectAnnotation(annotation)
              }}
              style={{
                left,
                top,
                width: (annotation.width / pageWidth) * previewWidth,
                color: annotation.color,
                fontFamily: 'var(--serif)',
                fontSize: `${(annotation.fontSize / pageWidth) * previewWidth}px`,
                fontStyle:
                  annotation.variant === 'italic' ||
                  annotation.variant === 'boldItalic'
                    ? 'italic'
                    : 'normal',
                fontWeight:
                  annotation.variant === 'bold' ||
                  annotation.variant === 'boldItalic'
                    ? 700
                    : 400,
              }}
            >
              {annotation.text}
            </span>
          )
        }

        return (
          <span
            className={`annotation-overlay__image ${
              isSelected ? 'is-selected' : ''
            }`}
            key={annotation.id}
            onPointerDown={(event) => {
              event.stopPropagation()
              onSelectAnnotation(annotation)

              if (mode !== 'move') {
                return
              }

              const pagePoint = getPagePoint(event)

              if (!pagePoint) {
                return
              }

              overlayRef.current?.setPointerCapture(event.pointerId)
              setDragState({
                id: annotation.id,
                offsetX: pagePoint.x - annotation.x,
                offsetY: pagePoint.y - annotation.y,
              })
            }}
            onClick={(event) => {
              event.stopPropagation()
              onSelectAnnotation(annotation)
            }}
            style={{
              left,
              top,
              width: (annotation.width / pageWidth) * previewWidth,
              height: (annotation.height / pageHeight) * previewHeight,
            }}
          >
            <img
              alt={annotation.name}
              draggable={false}
              src={imageBytesToDataUrl(annotation.bytes, annotation.mimeType)}
            />
          </span>
        )
      })}
    </div>
  )
}

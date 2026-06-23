import { useMemo, useState } from 'react'
import type {
  Annotation,
  ImageDraft,
  PageSize,
  TextDraft,
} from '../types/pdf'
import { fitImageToPage } from '../lib/images'

export function useAnnotations() {
  const [annotations, setAnnotations] = useState<Annotation[]>([])

  const getCurrentPageAnnotations = (pageNumber: number) =>
    annotations.filter((annotation) => annotation.pageNumber === pageNumber)

  const clearAnnotations = () => {
    setAnnotations([])
  }

  const replaceAnnotations = (nextAnnotations: Annotation[]) => {
    setAnnotations(nextAnnotations)
  }

  const removeAnnotation = (id: string) => {
    setAnnotations((current) => current.filter((annotation) => annotation.id !== id))
  }

  const placeText = (
    pageNumber: number,
    point: { x: number; y: number },
    textDraft: TextDraft,
  ) => {
    const trimmedText = textDraft.text.trim()

    if (!trimmedText) {
      return {
        annotationId: null,
        message: 'Enter text before placing it.',
      }
    }

    const annotationId = crypto.randomUUID()

    setAnnotations((current) => [
      ...current,
      {
        id: annotationId,
        type: 'text',
        pageNumber,
        x: point.x,
        y: point.y,
        width: textDraft.width,
        text: trimmedText,
        fontSize: textDraft.fontSize,
        color: textDraft.color,
        variant: textDraft.variant,
      },
    ])

    return {
      annotationId,
      message: 'Text placed.',
    }
  }

  const placeImage = (
    pageNumber: number,
    point: { x: number; y: number },
    imageDraft: ImageDraft,
    pageSize: PageSize,
  ) => {
    if (!imageDraft) {
      return {
        annotationId: null,
        message: 'Upload an image before placing it.',
      }
    }

    const fittedSize = fitImageToPage(imageDraft, pageSize)
    const annotationId = crypto.randomUUID()

    setAnnotations((current) => [
      ...current,
      {
        id: annotationId,
        type: 'image',
        pageNumber,
        x: point.x,
        y: point.y,
        width: fittedSize.width,
        height: fittedSize.height,
        mimeType: imageDraft.mimeType,
        bytes: imageDraft.bytes.slice(0),
        name: imageDraft.name,
      },
    ])

    return {
      annotationId,
      message: 'Image placed.',
    }
  }

  const moveAnnotation = (
    id: string,
    point: { x: number; y: number },
  ) => {
    setAnnotations((current) =>
      current.map((annotation) => {
        if (annotation.id !== id) {
          return annotation
        }

        return {
          ...annotation,
          x: point.x,
          y: point.y,
        }
      }),
    )
  }

  const updateTextAnnotation = (
    id: string,
    updates: Partial<Pick<Extract<Annotation, { type: 'text' }>, 'text' | 'width' | 'fontSize' | 'color' | 'variant'>>,
  ) => {
    setAnnotations((current) =>
      current.map((annotation) =>
        annotation.id === id && annotation.type === 'text'
          ? { ...annotation, ...updates }
          : annotation,
      ),
    )
  }

  const duplicateAnnotation = (
    annotation: Annotation,
  ): string => {
    const offset = { x: -16, y: 16 }
    const duplicateId = crypto.randomUUID()

    const point = {
      x: annotation.x + offset.x,
      y: annotation.y + offset.y,
    }
    const duplicate =
      annotation.type === 'image'
        ? {
            ...annotation,
            id: duplicateId,
            x: point.x,
            y: point.y,
            bytes: annotation.bytes.slice(0),
          }
        : {
            ...annotation,
            id: duplicateId,
            x: point.x,
            y: point.y,
          }

    setAnnotations((current) => [...current, duplicate])

    return duplicateId
  }

  const nudgeAnnotation = (
    id: string,
    delta: { x: number; y: number },
  ) => {
    setAnnotations((current) =>
      current.map((annotation) => {
        if (annotation.id !== id) {
          return annotation
        }

        return {
          ...annotation,
          x: annotation.x + delta.x,
          y: annotation.y + delta.y,
        }
      }),
    )
  }

  const resizeImageAnnotation = (
    id: string,
    size: { width: number; height: number },
  ) => {
    setAnnotations((current) =>
      current.map((annotation) => {
        if (annotation.id !== id || annotation.type !== 'image') {
          return annotation
        }

        return {
          ...annotation,
          width: size.width,
          height: size.height,
        }
      }),
    )
  }

  return {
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
  }
}

export function usePreviewMetrics(currentPageSize: PageSize | undefined) {
  return useMemo(() => {
    const pageWidth = currentPageSize?.width ?? 612
    const pageHeight = currentPageSize?.height ?? 792
    const previewWidth = Math.min(pageWidth, 860)
    const previewHeight = currentPageSize
      ? (previewWidth / pageWidth) * pageHeight
      : 0

    return {
      pageWidth,
      pageHeight,
      previewWidth,
      previewHeight,
    }
  }, [currentPageSize])
}

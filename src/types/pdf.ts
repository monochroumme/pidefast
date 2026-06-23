export type FontVariant = 'regular' | 'bold' | 'italic' | 'boldItalic'

export type ToolMode = 'text' | 'image' | 'move'

export type PageSize = {
  width: number
  height: number
}

export type PdfDocumentProxy = {
  numPages: number
  getPage: (page: number) => Promise<{
    getViewport: (options: { scale: number }) => PageSize
  }>
}

export type TextAnnotation = {
  id: string
  type: 'text'
  pageNumber: number
  x: number
  y: number
  width: number
  text: string
  fontSize: number
  color: string
  variant: FontVariant
}

export type ImageAnnotation = {
  id: string
  type: 'image'
  pageNumber: number
  x: number
  y: number
  width: number
  height: number
  mimeType: string
  bytes: ArrayBuffer
  name: string
}

export type Annotation = TextAnnotation | ImageAnnotation

export type FontBytes = Record<FontVariant, ArrayBuffer>

export type TextDraft = {
  text: string
  width: number
  fontSize: number
  color: string
  variant: FontVariant
}

export type ImageDraft = {
  name: string
  mimeType: string
  bytes: ArrayBuffer
  width: number
  height: number
} | null

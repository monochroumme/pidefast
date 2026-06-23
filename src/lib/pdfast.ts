import type { Annotation, ImageAnnotation } from '../types/pdf'

type SerializedImageAnnotation = Omit<ImageAnnotation, 'bytes'> & {
  bytesBase64: string
}

type SerializedAnnotation =
  | Extract<Annotation, { type: 'text' }>
  | SerializedImageAnnotation

type PdfastSession = {
  format: 'pidefast-edits'
  version: 1
  pdfName: string
  savedAt: string
  annotations: SerializedAnnotation[]
}

export async function createPdfastBlob(pdfName: string, annotations: Annotation[]) {
  const session: PdfastSession = {
    format: 'pidefast-edits',
    version: 1,
    pdfName,
    savedAt: new Date().toISOString(),
    annotations: await Promise.all(annotations.map(serializeAnnotation)),
  }

  return new Blob([JSON.stringify(session, null, 2)], {
    type: 'application/vnd.pidefast+json',
  })
}

export async function readPdfastFile(file: File): Promise<Annotation[]> {
  const session = JSON.parse(await file.text()) as Partial<PdfastSession>

  if (
    session.format !== 'pidefast-edits' ||
    session.version !== 1 ||
    !Array.isArray(session.annotations)
  ) {
    throw new Error('Choose a valid .pdfast edits file.')
  }

  return Promise.all(session.annotations.map(deserializeAnnotation))
}

export function pdfastFileName(pdfName: string) {
  const baseName = pdfName.replace(/\.pdf$/i, '') || 'edits'

  return `${baseName}.pdfast`
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

async function serializeAnnotation(
  annotation: Annotation,
): Promise<SerializedAnnotation> {
  if (annotation.type === 'text') {
    return annotation
  }

  return {
    ...annotation,
    bytesBase64: arrayBufferToBase64(annotation.bytes),
  }
}

async function deserializeAnnotation(
  annotation: SerializedAnnotation,
): Promise<Annotation> {
  if (annotation.type === 'text') {
    return annotation
  }

  const { bytesBase64, ...imageAnnotation } = annotation

  return {
    ...imageAnnotation,
    bytes: base64ToArrayBuffer(bytesBase64),
  }
}

function arrayBufferToBase64(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''

  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }

  return btoa(binary)
}

function base64ToArrayBuffer(base64: string) {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }

  return bytes.buffer
}

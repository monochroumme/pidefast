import fontkit from '@pdf-lib/fontkit'
import { PDFDocument, PDFPage, PDFFont, StandardFonts, rgb } from 'pdf-lib'
import type { Annotation, FontBytes } from '../types/pdf'
import { hexToRgb } from './color'

export async function createEditedPdf(
  pdfBytes: Uint8Array,
  fontBytes: FontBytes,
  annotations: Annotation[],
) {
  const doc = await PDFDocument.load(pdfBytes)
  doc.registerFontkit(fontkit)

  const embeddedFonts = {
    regular: await doc.embedFont(fontBytes.regular),
    bold: await doc.embedFont(fontBytes.bold),
    italic: await doc.embedFont(fontBytes.italic),
    boldItalic: await doc.embedFont(fontBytes.boldItalic),
  }
  const symbolFont = await doc.embedFont(StandardFonts.ZapfDingbats)

  const pages = doc.getPages()

  for (const annotation of annotations) {
    const page = pages[annotation.pageNumber - 1]

    if (!page) {
      continue
    }

    const { height } = page.getSize()

    if (annotation.type === 'text') {
      const { r, g, b } = hexToRgb(annotation.color)
      const font = embeddedFonts[annotation.variant]
      const ascenderOffset = font.heightAtSize(annotation.fontSize, {
        descender: false,
      })
      const textTopOffset = (ascenderOffset + annotation.fontSize) / 2

      drawTextWithFallback({
        page,
        text: annotation.text,
        x: annotation.x,
        y: height - annotation.y - textTopOffset,
        fontSize: annotation.fontSize,
        primaryFont: font,
        symbolFont,
        color: rgb(r / 255, g / 255, b / 255),
        maxWidth: annotation.width,
        lineHeight: annotation.fontSize * 1.2,
      })
      continue
    }

    const image =
      annotation.mimeType === 'image/png'
        ? await doc.embedPng(annotation.bytes)
        : await doc.embedJpg(annotation.bytes)

    page.drawImage(image, {
      x: annotation.x,
      y: height - annotation.y - annotation.height,
      width: annotation.width,
      height: annotation.height,
    })
  }

  return doc.save()
}

type DrawTextWithFallbackOptions = {
  page: PDFPage
  text: string
  x: number
  y: number
  fontSize: number
  primaryFont: PDFFont
  symbolFont: PDFFont
  color: ReturnType<typeof rgb>
  maxWidth: number
  lineHeight: number
}

function drawTextWithFallback({
  page,
  text,
  x,
  y,
  fontSize,
  primaryFont,
  symbolFont,
  color,
  maxWidth,
  lineHeight,
}: DrawTextWithFallbackOptions) {
  const lines = wrapText(text, maxWidth, fontSize, primaryFont, symbolFont)

  lines.forEach((line, lineIndex) => {
    let cursorX = x
    const cursorY = y - lineIndex * lineHeight

    for (const run of splitFallbackRuns(line)) {
      const font = run.kind === 'symbol' ? symbolFont : primaryFont

      page.drawText(run.text, {
        x: cursorX,
        y: cursorY,
        size: fontSize,
        font,
        color,
      })

      cursorX += font.widthOfTextAtSize(run.text, fontSize)
    }
  })
}

function wrapText(
  text: string,
  maxWidth: number,
  fontSize: number,
  primaryFont: PDFFont,
  symbolFont: PDFFont,
) {
  const lines: string[] = []

  for (const paragraph of text.split('\n')) {
    const words = paragraph.split(/(\s+)/)
    let line = ''

    for (const word of words) {
      const nextLine = `${line}${word}`

      if (
        line &&
        textWidth(nextLine, fontSize, primaryFont, symbolFont) > maxWidth
      ) {
        lines.push(line.trimEnd())
        line = word.trimStart()
      } else {
        line = nextLine
      }
    }

    lines.push(line)
  }

  return lines
}

function splitFallbackRuns(text: string) {
  const runs: Array<{ kind: 'primary' | 'symbol'; text: string }> = []

  for (const char of text) {
    const kind = isSymbolFallbackChar(char) ? 'symbol' : 'primary'
    const previous = runs[runs.length - 1]

    if (previous?.kind === kind) {
      previous.text += char
    } else {
      runs.push({ kind, text: char })
    }
  }

  return runs
}

function textWidth(
  text: string,
  fontSize: number,
  primaryFont: PDFFont,
  symbolFont: PDFFont,
) {
  return splitFallbackRuns(text).reduce((width, run) => {
    const font = run.kind === 'symbol' ? symbolFont : primaryFont

    return width + font.widthOfTextAtSize(run.text, fontSize)
  }, 0)
}

function isSymbolFallbackChar(char: string) {
  return char === '✓' || char === '✔' || char === '✗'
}

export function createPdfObjectUrl(bytes: Uint8Array) {
  const buffer = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(buffer).set(bytes)

  return URL.createObjectURL(new Blob([buffer], { type: 'application/pdf' }))
}

export function printPdfUrl(url: string) {
  const printFrame = document.createElement('iframe')

  printFrame.src = url
  printFrame.title = 'PiDeFast print output'
  printFrame.style.position = 'fixed'
  printFrame.style.right = '0'
  printFrame.style.bottom = '0'
  printFrame.style.width = '0'
  printFrame.style.height = '0'
  printFrame.style.border = '0'

  printFrame.onload = () => {
    printFrame.contentWindow?.focus()
    printFrame.contentWindow?.print()
  }

  document.body.append(printFrame)
  window.setTimeout(() => {
    printFrame.remove()
    URL.revokeObjectURL(url)
  }, 120_000)
}

export function outputName(pdfName: string) {
  const baseName = pdfName.replace(/\.pdf$/i, '') || 'document'

  return `${baseName}-pidefast.pdf`
}

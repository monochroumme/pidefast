import { useEffect, useState } from 'react'
import type { PageSize, PdfDocumentProxy } from '../types/pdf'

export function usePdfDocument() {
  const [pdfName, setPdfName] = useState('')
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [pageSizes, setPageSizes] = useState<PageSize[]>([])
  const [pageNumber, setPageNumber] = useState(1)

  useEffect(() => {
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl)
      }
    }
  }, [pdfUrl])

  const loadPdfFile = async (file: File | null) => {
    if (!file) {
      return null
    }

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      return 'Choose a PDF file.'
    }

    const nextPdfUrl = URL.createObjectURL(file)

    setPdfUrl((currentPdfUrl) => {
      if (currentPdfUrl) {
        URL.revokeObjectURL(currentPdfUrl)
      }

      return nextPdfUrl
    })
    setPdfBytes(new Uint8Array(await file.arrayBuffer()))
    setPdfName(file.name)
    setPageNumber(1)
    setPageSizes([])

    return `${file.name} loaded.`
  }

  const handleDocumentLoad = async (pdf: PdfDocumentProxy) => {
    const sizes = await Promise.all(
      Array.from({ length: pdf.numPages }, async (_, index) => {
        const page = await pdf.getPage(index + 1)
        const viewport = page.getViewport({ scale: 1 })

        return {
          width: viewport.width,
          height: viewport.height,
        }
      }),
    )

    setPageSizes(sizes)
  }

  const goToPreviousPage = () => {
    setPageNumber((current) => Math.max(1, current - 1))
  }

  const goToNextPage = () => {
    setPageNumber((current) => Math.min(pageSizes.length, current + 1))
  }

  return {
    pdfName,
    pdfBytes,
    pdfUrl,
    pageSizes,
    pageNumber,
    currentPageSize: pageSizes[pageNumber - 1],
    loadPdfFile,
    handleDocumentLoad,
    goToPreviousPage,
    goToNextPage,
  }
}

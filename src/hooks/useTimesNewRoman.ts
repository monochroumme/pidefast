import { useEffect, useState } from 'react'
import { loadTimesNewRoman, replaceRegularFont } from '../lib/fonts'
import type { FontBytes } from '../types/pdf'

export function useTimesNewRoman() {
  const [fontBytes, setFontBytes] = useState<FontBytes | null>(null)
  const [fontStatus, setFontStatus] = useState('Loading Times New Roman...')

  useEffect(() => {
    let isMounted = true

    async function loadDefaultFont() {
      try {
        const loadedFonts = await loadTimesNewRoman()

        if (!isMounted) {
          return
        }

        setFontBytes(loadedFonts)
        setFontStatus('Times New Roman loaded from /public/fonts.')
      } catch (error) {
        if (!isMounted) {
          return
        }

        setFontStatus(
          error instanceof Error
            ? error.message
            : 'Times New Roman could not be loaded.',
        )
      }
    }

    loadDefaultFont()

    return () => {
      isMounted = false
    }
  }, [])

  const overrideRegularFont = async (file: File | null) => {
    if (!file) {
      return
    }

    const bytes = await file.arrayBuffer()

    setFontBytes((current) => replaceRegularFont(current, bytes))
    setFontStatus(`${file.name} loaded as the default regular font.`)
  }

  return {
    fontBytes,
    fontStatus,
    overrideRegularFont,
  }
}

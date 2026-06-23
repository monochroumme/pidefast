import type { FontBytes, FontVariant } from '../types/pdf'

export const timesFontUrls: Record<FontVariant, string> = {
  regular: '/fonts/TimesNewRoman/Times%20New%20Roman.ttf',
  bold: '/fonts/TimesNewRoman/Times%20New%20Roman%20Bold.ttf',
  italic: '/fonts/TimesNewRoman/Times%20New%20Roman%20Italic.ttf',
  boldItalic: '/fonts/TimesNewRoman/Times%20New%20Roman%20Bold%20Italic.ttf',
}

export async function loadTimesNewRoman(): Promise<FontBytes> {
  const entries = await Promise.all(
    Object.entries(timesFontUrls).map(async ([variant, url]) => {
      const response = await fetch(url)

      if (!response.ok) {
        throw new Error(`Could not load ${url}`)
      }

      return [variant, await response.arrayBuffer()] as const
    }),
  )

  return Object.fromEntries(entries) as FontBytes
}

export function replaceRegularFont(
  currentFontBytes: FontBytes | null,
  regularFontBytes: ArrayBuffer,
): FontBytes {
  return {
    regular: regularFontBytes,
    bold: currentFontBytes?.bold ?? regularFontBytes,
    italic: currentFontBytes?.italic ?? regularFontBytes,
    boldItalic: currentFontBytes?.boldItalic ?? regularFontBytes,
  }
}

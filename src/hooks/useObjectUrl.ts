import { useEffect, useState } from 'react'

export function useObjectUrl() {
  const [objectUrl, setObjectUrl] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [objectUrl])

  const replaceObjectUrl = (nextUrl: string | null) => {
    setObjectUrl((currentUrl) => {
      if (currentUrl) {
        URL.revokeObjectURL(currentUrl)
      }

      return nextUrl
    })
  }

  return {
    objectUrl,
    replaceObjectUrl,
  }
}

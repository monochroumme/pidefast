export async function readImageFile(file: File) {
  const [bytes, dimensions] = await Promise.all([
    file.arrayBuffer(),
    getImageDimensions(file),
  ])

  return {
    name: file.name,
    mimeType: file.type,
    bytes,
    ...dimensions,
  }
}

function getImageDimensions(file: File) {
  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve({
        width: image.naturalWidth,
        height: image.naturalHeight,
      })
    }

    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read image dimensions.'))
    }

    image.src = url
  })
}

export function fitImageToPage(
  imageSize: { width: number; height: number },
  pageSize: { width: number; height: number },
) {
  const scale = Math.min(
    1,
    pageSize.width / imageSize.width,
    pageSize.height / imageSize.height,
  )

  return {
    width: imageSize.width * scale,
    height: imageSize.height * scale,
  }
}

export function clampPointToPage(
  point: { x: number; y: number },
  size: { width: number; height: number },
  pageSize: { width: number; height: number },
) {
  return {
    x: Math.max(0, Math.min(point.x, pageSize.width - size.width)),
    y: Math.max(0, Math.min(point.y, pageSize.height - size.height)),
  }
}

export function imageBytesToDataUrl(bytes: ArrayBuffer, mimeType: string) {
  const binary = Array.from(new Uint8Array(bytes), (byte) =>
    String.fromCharCode(byte),
  ).join('')

  return `data:${mimeType};base64,${btoa(binary)}`
}

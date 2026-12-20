/** Lado maior máximo do banner exportado (px). Imagens menores não são ampliadas. */
export const BANNER_MAX_OUTPUT = 1600

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

/** Retângulo em px da imagem original. */
export interface SourceRect {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Recorta `source` da imagem e devolve como WebP (ou JPEG, em navegadores que não geram WebP).
 * A proporção do recorte é mantida; o lado maior é limitado a `maxOutput` e nunca é ampliado.
 */
export async function exportCrop(
  image: HTMLImageElement,
  source: SourceRect,
  maxOutput: number = BANNER_MAX_OUTPUT,
): Promise<Blob> {
  const longest = Math.max(source.width, source.height)
  const k = Math.min(1, maxOutput / longest)
  const width = Math.max(1, Math.round(source.width * k))
  const height = Math.max(1, Math.round(source.height * k))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const context = canvas.getContext('2d')
  if (!context) throw new Error('Não foi possível processar a imagem neste navegador.')

  context.drawImage(image, source.x, source.y, source.width, source.height, 0, 0, width, height)

  const webp = await canvasToBlob(canvas, 'image/webp', 0.85)
  if (webp && webp.type === 'image/webp') return webp

  const jpeg = await canvasToBlob(canvas, 'image/jpeg', 0.88)
  if (jpeg) return jpeg

  throw new Error('Não foi possível converter a imagem.')
}

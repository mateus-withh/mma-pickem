/** Cor de fundo quando a imagem é reduzida e não preenche o quadrado inteiro. */
export const BANNER_FILL = '#0b0b10'

/** Lado máximo do banner exportado (px). Uma imagem 1200x1200 não perde resolução. */
export const BANNER_MAX_OUTPUT = 1200

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

export interface SquareCropParams {
  /** 1 = a imagem cobre o quadrado; maior que 1 aproxima; menor que 1 mostra a imagem inteira com fundo. */
  zoom: number
  /** Deslocamento do centro da imagem em relação ao centro do quadrado, em px de tela. */
  offsetX: number
  offsetY: number
  /** Lado do quadrado de edição na tela, em px. */
  viewportSize: number
  /** Lado máximo da imagem exportada (padrão: BANNER_MAX_OUTPUT). */
  maxOutput?: number
}

/**
 * Desenha, num quadrado, exatamente o que o editor mostra e devolve como WebP
 * (ou JPEG, em navegadores que não geram WebP).
 */
export async function exportSquareCrop(image: HTMLImageElement, params: SquareCropParams): Promise<Blob> {
  const { zoom, offsetX, offsetY, viewportSize, maxOutput = BANNER_MAX_OUTPUT } = params
  const naturalWidth = image.naturalWidth
  const naturalHeight = image.naturalHeight

  // px de tela por px da imagem
  const scale = (viewportSize / Math.min(naturalWidth, naturalHeight)) * zoom
  // lado (em px da imagem original) da área visível no quadrado
  const visible = viewportSize / scale
  // não amplia além da resolução original
  const output = Math.max(1, Math.min(maxOutput, Math.round(visible)))
  const k = output / visible

  const canvas = document.createElement('canvas')
  canvas.width = output
  canvas.height = output

  const context = canvas.getContext('2d')
  if (!context) throw new Error('Não foi possível processar a imagem neste navegador.')

  context.fillStyle = BANNER_FILL
  context.fillRect(0, 0, output, output)

  // canto superior esquerdo da área visível, em px da imagem original
  const sourceX = naturalWidth / 2 - offsetX / scale - visible / 2
  const sourceY = naturalHeight / 2 - offsetY / scale - visible / 2
  context.drawImage(image, -sourceX * k, -sourceY * k, naturalWidth * k, naturalHeight * k)

  const webp = await canvasToBlob(canvas, 'image/webp', 0.85)
  if (webp && webp.type === 'image/webp') return webp

  const jpeg = await canvasToBlob(canvas, 'image/jpeg', 0.88)
  if (jpeg) return jpeg

  throw new Error('Não foi possível converter a imagem.')
}

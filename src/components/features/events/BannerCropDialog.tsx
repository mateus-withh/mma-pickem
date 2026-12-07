import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { BANNER_FILL, exportSquareCrop } from '@/utils/image'

/** Lado do quadrado de edição, em px (cabe numa tela de celular). */
const VIEWPORT = 272
const MAX_ZOOM = 3

/** Mantém a imagem cobrindo o quadrado; se ela for menor que o quadrado num eixo, centraliza. */
function clampOffset(offset: number, imageSize: number): number {
  const limit = Math.max(0, (imageSize - VIEWPORT) / 2)
  return Math.min(limit, Math.max(-limit, offset))
}

interface BannerCropDialogProps {
  file: File
  onCancel: () => void
  onConfirm: (blob: Blob) => void
  /** Título do modal (padrão: "Ajustar banner"). */
  title?: string
  /** Lado máximo da imagem exportada, em px (padrão: 1200, o do banner). */
  maxOutput?: number
}

export function BannerCropDialog({ file, onCancel, onConfirm, title = 'Ajustar banner', maxOutput }: BannerCropDialogProps) {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [isExporting, setIsExporting] = useState(false)
  const drag = useRef<{ pointerX: number; pointerY: number; startX: number; startY: number } | null>(null)

  useEffect(() => {
    const url = URL.createObjectURL(file)
    const element = new Image()
    element.onload = () => setImage(element)
    element.onerror = () => setError('Não foi possível ler essa imagem. Tente outro arquivo (JPG, PNG ou WebP).')
    element.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])

  const naturalWidth = image?.naturalWidth ?? 1
  const naturalHeight = image?.naturalHeight ?? 1
  const baseScale = VIEWPORT / Math.min(naturalWidth, naturalHeight)
  // zoom mínimo = a imagem inteira cabendo no quadrado (1 se ela já for quadrada)
  const minZoom = Math.min(naturalWidth, naturalHeight) / Math.max(naturalWidth, naturalHeight)

  const scale = baseScale * zoom
  const displayWidth = naturalWidth * scale
  const displayHeight = naturalHeight * scale

  function handleZoomChange(nextZoom: number) {
    setZoom(nextZoom)
    const nextScale = baseScale * nextZoom
    setOffset((current) => ({
      x: clampOffset(current.x, naturalWidth * nextScale),
      y: clampOffset(current.y, naturalHeight * nextScale),
    }))
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      startX: offset.x,
      startY: offset.y,
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current
    if (!current) return
    setOffset({
      x: clampOffset(current.startX + event.clientX - current.pointerX, displayWidth),
      y: clampOffset(current.startY + event.clientY - current.pointerY, displayHeight),
    })
  }

  function handlePointerEnd() {
    drag.current = null
  }

  async function handleConfirm() {
    if (!image) return
    setIsExporting(true)
    setError(null)
    try {
      const blob = await exportSquareCrop(image, {
        zoom,
        offsetX: offset.x,
        offsetY: offset.y,
        viewportSize: VIEWPORT,
        maxOutput,
      })
      onConfirm(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível processar a imagem.')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <Modal title={title} onClose={onCancel}>
      <div className="space-y-4">
        <p className="text-xs text-arena-text-muted">
          Arraste para posicionar e use o zoom para aproximar ou afastar. O quadrado abaixo é exatamente o
          que aparece no app.
        </p>

        <div
          className="relative mx-auto touch-none select-none overflow-hidden rounded-lg border border-arena-border"
          style={{ width: VIEWPORT, height: VIEWPORT, background: BANNER_FILL, cursor: 'grab' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        >
          {image ? (
            <img
              src={image.src}
              alt=""
              draggable={false}
              className="pointer-events-none select-none"
              style={{
                position: 'absolute',
                maxWidth: 'none',
                width: displayWidth,
                height: displayHeight,
                left: VIEWPORT / 2 + offset.x - displayWidth / 2,
                top: VIEWPORT / 2 + offset.y - displayHeight / 2,
              }}
            />
          ) : (
            !error && (
              <p className="absolute inset-0 flex items-center justify-center text-xs text-arena-text-faint">
                Carregando imagem...
              </p>
            )
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-arena-text-muted" htmlFor="banner-zoom">
            Zoom
          </label>
          <input
            id="banner-zoom"
            type="range"
            min={Math.min(minZoom, 1)}
            max={MAX_ZOOM}
            step={0.01}
            value={zoom}
            disabled={!image}
            onChange={(event) => handleZoomChange(Number(event.target.value))}
            className="w-full accent-arena-red"
          />
        </div>

        {error && <p className="text-xs text-arena-red">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="button" variant="primary" onClick={handleConfirm} disabled={!image || isExporting}>
            {isExporting ? 'Processando...' : 'Usar esta imagem'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

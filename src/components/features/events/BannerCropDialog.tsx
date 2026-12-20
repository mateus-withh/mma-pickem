import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import clsx from 'clsx'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { exportCrop } from '@/utils/image'

/** Maior lado da área de edição, em px (cabe numa tela de celular). */
const STAGE_MAX = 340
/** Menor lado do recorte, em px da área de edição. */
const MIN_SIDE = 48

interface Rect {
  x: number
  y: number
  w: number
  h: number
}

type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

const ALL_HANDLES: Handle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']
const CORNER_HANDLES: Handle[] = ['nw', 'ne', 'se', 'sw']

const HANDLE_POSITION: Record<Handle, string> = {
  nw: 'left-0 top-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize',
  n: 'left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize',
  ne: 'left-full top-0 -translate-x-1/2 -translate-y-1/2 cursor-nesw-resize',
  e: 'left-full top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize',
  se: 'left-full top-full -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize',
  s: 'left-1/2 top-full -translate-x-1/2 -translate-y-1/2 cursor-ns-resize',
  sw: 'left-0 top-full -translate-x-1/2 -translate-y-1/2 cursor-nesw-resize',
  w: 'left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize',
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Maior retângulo de proporção `ratio` (largura/altura) que cabe em `bounds`, centrado em (cx, cy). */
function fitRatio(ratio: number, bounds: { w: number; h: number }, cx: number, cy: number): Rect {
  let w = bounds.w
  let h = w / ratio
  if (h > bounds.h) {
    h = bounds.h
    w = h * ratio
  }
  return {
    x: clamp(cx - w / 2, 0, bounds.w - w),
    y: clamp(cy - h / 2, 0, bounds.h - h),
    w,
    h,
  }
}

/** Novo retângulo ao arrastar uma alça. Com `ratio`, só os cantos são usados e a proporção é mantida. */
function resizeRect(
  start: Rect,
  handle: Handle,
  dx: number,
  dy: number,
  bounds: { w: number; h: number },
  ratio: number | null,
): Rect {
  const movesW = handle.includes('w')
  const movesE = handle.includes('e')
  const movesN = handle.includes('n')
  const movesS = handle.includes('s')

  if (ratio) {
    const anchorX = movesW ? start.x + start.w : start.x
    const anchorY = movesN ? start.y + start.h : start.y
    const pointerX = movesW ? start.x + dx : start.x + start.w + dx
    let w = Math.abs(pointerX - anchorX)

    const roomX = movesW ? anchorX : bounds.w - anchorX
    const roomY = movesN ? anchorY : bounds.h - anchorY
    w = Math.min(w, roomX, roomY * ratio)
    w = Math.max(w, Math.min(MIN_SIDE, MIN_SIDE * ratio))
    const h = w / ratio

    return { x: movesW ? anchorX - w : anchorX, y: movesN ? anchorY - h : anchorY, w, h }
  }

  let left = start.x
  let top = start.y
  let right = start.x + start.w
  let bottom = start.y + start.h

  if (movesW) left = clamp(start.x + dx, 0, right - MIN_SIDE)
  if (movesE) right = clamp(right + dx, left + MIN_SIDE, bounds.w)
  if (movesN) top = clamp(start.y + dy, 0, bottom - MIN_SIDE)
  if (movesS) bottom = clamp(bottom + dy, top + MIN_SIDE, bounds.h)

  return { x: left, y: top, w: right - left, h: bottom - top }
}

interface RatioOption {
  id: string
  label: string
  /** null = livre. */
  ratio: number | null
}

interface BannerCropDialogProps {
  file: File
  onCancel: () => void
  onConfirm: (blob: Blob) => void
  /** Título do modal (padrão: "Ajustar banner"). */
  title?: string
  /** Lado maior máximo da imagem exportada, em px. */
  maxOutput?: number
  /** Proporção fixa (largura/altura), ex: 1 para quadrado. Sem ela o recorte é livre, começando na imagem inteira. */
  fixedAspect?: number
}

export function BannerCropDialog({
  file,
  onCancel,
  onConfirm,
  title = 'Ajustar banner',
  maxOutput,
  fixedAspect,
}: BannerCropDialogProps) {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [crop, setCrop] = useState<Rect | null>(null)
  const [ratio, setRatio] = useState<number | null>(fixedAspect ?? null)
  const [ratioId, setRatioId] = useState(fixedAspect ? 'fixed' : 'free')
  const [isExporting, setIsExporting] = useState(false)
  const gesture = useRef<{
    kind: 'move' | Handle
    startX: number
    startY: number
    rect: Rect
  } | null>(null)

  useEffect(() => {
    const url = URL.createObjectURL(file)
    const element = new Image()
    element.onload = () => setImage(element)
    element.onerror = () =>
      setError('Não foi possível ler essa imagem. Tente outro arquivo (JPG, PNG ou WebP).')
    element.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])

  const naturalWidth = image?.naturalWidth ?? 1
  const naturalHeight = image?.naturalHeight ?? 1
  // a imagem inteira cabe na área de edição; o resto da conta é em px dessa área
  const scale = Math.min(STAGE_MAX / naturalWidth, STAGE_MAX / naturalHeight)
  const stage = { w: naturalWidth * scale, h: naturalHeight * scale }

  // ao carregar: recorte inicial = imagem inteira (ou o maior recorte da proporção fixa)
  useEffect(() => {
    if (!image) return
    const bounds = { w: image.naturalWidth * scale, h: image.naturalHeight * scale }
    setCrop(
      fixedAspect
        ? fitRatio(fixedAspect, bounds, bounds.w / 2, bounds.h / 2)
        : { x: 0, y: 0, w: bounds.w, h: bounds.h },
    )
  }, [image, scale, fixedAspect])

  const options = useMemo<RatioOption[]>(
    () => [
      { id: 'free', label: 'Livre', ratio: null },
      { id: 'original', label: 'Original', ratio: naturalWidth / naturalHeight },
      { id: '1:1', label: '1:1', ratio: 1 },
      { id: '4:5', label: '4:5', ratio: 4 / 5 },
      { id: '16:9', label: '16:9', ratio: 16 / 9 },
    ],
    [naturalWidth, naturalHeight],
  )

  function chooseRatio(option: RatioOption) {
    setRatioId(option.id)
    setRatio(option.ratio)
    if (option.ratio && crop) {
      setCrop(fitRatio(option.ratio, stage, crop.x + crop.w / 2, crop.y + crop.h / 2))
    }
  }

  function startGesture(kind: 'move' | Handle, event: PointerEvent<HTMLElement>) {
    if (!crop) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    gesture.current = { kind, startX: event.clientX, startY: event.clientY, rect: crop }
  }

  function moveGesture(event: PointerEvent<HTMLElement>) {
    const current = gesture.current
    if (!current) return
    const dx = event.clientX - current.startX
    const dy = event.clientY - current.startY

    if (current.kind === 'move') {
      setCrop({
        ...current.rect,
        x: clamp(current.rect.x + dx, 0, stage.w - current.rect.w),
        y: clamp(current.rect.y + dy, 0, stage.h - current.rect.h),
      })
    } else {
      setCrop(resizeRect(current.rect, current.kind, dx, dy, stage, ratio))
    }
  }

  function endGesture() {
    gesture.current = null
  }

  async function handleConfirm() {
    if (!image || !crop) return
    setIsExporting(true)
    setError(null)
    try {
      const blob = await exportCrop(
        image,
        {
          x: crop.x / scale,
          y: crop.y / scale,
          width: crop.w / scale,
          height: crop.h / scale,
        },
        maxOutput,
      )
      onConfirm(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível processar a imagem.')
    } finally {
      setIsExporting(false)
    }
  }

  const outputWidth = crop ? Math.round(crop.w / scale) : 0
  const outputHeight = crop ? Math.round(crop.h / scale) : 0
  const handles = ratio ? CORNER_HANDLES : ALL_HANDLES

  return (
    <Modal title={title} onClose={onCancel}>
      <div className="space-y-4">
        <p className="text-xs text-arena-text-muted">
          O recorte começa com a imagem inteira. Arraste os cantos e as bordas para ajustar e arraste o meio
          para mover. O que ficar dentro da moldura é o que aparece no app.
        </p>

        {!fixedAspect && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Proporção do recorte">
            {options.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => chooseRatio(option)}
                aria-pressed={ratioId === option.id}
                className={clsx(
                  'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
                  ratioId === option.id
                    ? 'border-arena-red bg-arena-red/15 text-arena-text'
                    : 'border-arena-border text-arena-text-muted hover:text-arena-text',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex justify-center">
          <div
            className="relative touch-none select-none overflow-hidden rounded-sm bg-arena-bg"
            style={{ width: image ? stage.w : STAGE_MAX, height: image ? stage.h : 120 }}
          >
            {image ? (
              <img
                src={image.src}
                alt=""
                draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full select-none"
              />
            ) : (
              !error && (
                <p className="absolute inset-0 flex items-center justify-center text-xs text-arena-text-faint">
                  Carregando imagem...
                </p>
              )
            )}

            {crop && (
              <div
                role="presentation"
                className="absolute cursor-move border border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.62)]"
                style={{ left: crop.x, top: crop.y, width: crop.w, height: crop.h }}
                onPointerDown={(event) => startGesture('move', event)}
                onPointerMove={moveGesture}
                onPointerUp={endGesture}
                onPointerCancel={endGesture}
              >
                {handles.map((handle) => (
                  <span
                    key={handle}
                    role="presentation"
                    className={clsx(
                      'absolute flex h-7 w-7 items-center justify-center touch-none',
                      HANDLE_POSITION[handle],
                    )}
                    onPointerDown={(event) => startGesture(handle, event)}
                    onPointerMove={moveGesture}
                    onPointerUp={endGesture}
                    onPointerCancel={endGesture}
                  >
                    <span className="h-3 w-3 rounded-[2px] border border-black/60 bg-white" />
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {crop && (
          <p className="text-center font-mono text-xs text-arena-text-muted">
            Recorte: {outputWidth} × {outputHeight} px
          </p>
        )}

        {error && <p className="text-xs text-arena-red">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="button" variant="primary" onClick={handleConfirm} disabled={!crop || isExporting}>
            {isExporting ? 'Processando...' : 'Usar esta imagem'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

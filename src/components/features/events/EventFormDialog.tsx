import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ImagePlus, Crop, Trash2 } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { BannerCropDialog } from './BannerCropDialog'
import { uploadEventBanner, removeEventBanner } from '@/services/bannerService'
import { EVENT_STATUS_LABELS, EVENT_TYPE_LABELS } from '@/utils/mmaConstants'
import type { MmaEvent } from '@/types/event'

const eventFormSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do evento.').max(80, 'Máximo de 80 caracteres.'),
  date: z.string().min(1, 'Informe a data do evento.'),
  location: z.string().trim().max(80, 'Máximo de 80 caracteres.'),
  arena: z.string().trim().max(80, 'Máximo de 80 caracteres.'),
  type: z.enum(['PPV', 'FIGHT_NIGHT', 'SPECIAL']),
  status: z.enum(['DRAFT', 'OPEN_FOR_BETS', 'IN_PROGRESS', 'FINISHED']),
})

type EventFormValues = z.infer<typeof eventFormSchema>

/** `bannerUrl` ausente = não mexer no banner; `null` = remover; texto = novo banner. */
export type EventFormSubmitValues = EventFormValues & { bannerUrl?: string | null }

interface EventFormDialogProps {
  event?: MmaEvent
  onClose: () => void
  onSave: (values: EventFormSubmitValues) => Promise<void>
}

const MAX_FILE_SIZE = 25 * 1024 * 1024

export function EventFormDialog({ event, onClose, onSave }: EventFormDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  // imagem original escolhida (guardada para poder reajustar o enquadramento)
  const [sourceFile, setSourceFile] = useState<File | null>(null)
  const [isCropping, setIsCropping] = useState(false)
  // recorte final, pronto para enviar
  const [bannerBlob, setBannerBlob] = useState<Blob | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [removeBanner, setRemoveBanner] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      name: event?.name ?? '',
      date: event?.date ? event.date.slice(0, 10) : '',
      location: event?.location ?? '',
      arena: event?.arena ?? '',
      type: event?.type ?? 'FIGHT_NIGHT',
      status: event?.status ?? 'DRAFT',
    },
  })

  // libera a URL temporária da prévia quando ela muda ou o diálogo fecha
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const shownBanner = previewUrl ?? (removeBanner ? undefined : event?.bannerUrl)

  function handleFileChange(changeEvent: ChangeEvent<HTMLInputElement>) {
    const file = changeEvent.target.files?.[0]
    changeEvent.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setSubmitError('Selecione um arquivo de imagem (JPG, PNG ou WebP).')
      return
    }
    if (file.size > MAX_FILE_SIZE) {
      setSubmitError('A imagem é grande demais (máximo de 25 MB).')
      return
    }

    setSubmitError(null)
    setSourceFile(file)
    setIsCropping(true)
  }

  function handleCropConfirm(blob: Blob) {
    setBannerBlob(blob)
    setPreviewUrl(URL.createObjectURL(blob))
    setRemoveBanner(false)
    setIsCropping(false)
  }

  function handleCropCancel() {
    setIsCropping(false)
    // cancelou a primeira escolha: descarta a imagem; se já havia um recorte, mantém o anterior
    if (!bannerBlob) setSourceFile(null)
  }

  function handleRemoveBanner() {
    setSourceFile(null)
    setBannerBlob(null)
    setPreviewUrl(null)
    setRemoveBanner(true)
  }

  async function onSubmit(values: EventFormValues) {
    setSubmitError(null)
    let uploadedUrl: string | undefined

    try {
      let bannerUrl: string | null | undefined
      if (bannerBlob) {
        uploadedUrl = await uploadEventBanner(bannerBlob)
        bannerUrl = uploadedUrl
      } else if (removeBanner) {
        bannerUrl = null
      }

      await onSave(bannerUrl === undefined ? values : { ...values, bannerUrl })
    } catch (err) {
      if (uploadedUrl) void removeEventBanner(uploadedUrl)
      setSubmitError(err instanceof Error ? err.message : 'Erro ao salvar o evento.')
      return
    }

    // o banner antigo só é apagado depois que o evento foi salvo com sucesso
    if ((bannerBlob || removeBanner) && event?.bannerUrl) void removeEventBanner(event.bannerUrl)
    onClose()
  }

  return (
    <>
      <Modal title={event ? 'Editar evento' : 'Novo evento'} onClose={onClose}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-arena-text-muted">
              Banner do evento (opcional)
            </label>
            {shownBanner && (
              <img
                src={shownBanner}
                alt="Prévia do banner"
                className="mb-2 max-h-48 w-auto max-w-full rounded-md border border-arena-border object-contain"
              />
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" onClick={() => fileInputRef.current?.click()}>
                <ImagePlus size={14} /> {shownBanner ? 'Trocar imagem' : 'Escolher imagem'}
              </Button>
              {sourceFile && bannerBlob && (
                <Button type="button" variant="secondary" onClick={() => setIsCropping(true)}>
                  <Crop size={14} /> Ajustar
                </Button>
              )}
              {shownBanner && (
                <Button type="button" variant="ghost" onClick={handleRemoveBanner}>
                  <Trash2 size={14} /> Remover
                </Button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
            <p className="mt-1 text-xs text-arena-text-faint">
              O banner é quadrado (1:1). Depois de escolher a imagem, você ajusta o enquadramento.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-arena-text-muted" htmlFor="event-name">
              Nome do evento
            </label>
            <input
              id="event-name"
              {...register('name')}
              placeholder="Ex: Fight Night 250"
              className="w-full rounded-md border border-arena-border bg-arena-bg px-3 py-2 text-sm outline-none focus:border-arena-red"
            />
            {errors.name && <p className="mt-1 text-xs text-arena-red">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-arena-text-muted" htmlFor="event-date">
                Data
              </label>
              <input
                id="event-date"
                type="date"
                {...register('date')}
                className="w-full rounded-md border border-arena-border bg-arena-bg px-3 py-2 text-sm outline-none focus:border-arena-red"
              />
              {errors.date && <p className="mt-1 text-xs text-arena-red">{errors.date.message}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-arena-text-muted" htmlFor="event-type">
                Tipo
              </label>
              <select
                id="event-type"
                {...register('type')}
                className="w-full rounded-md border border-arena-border bg-arena-bg px-3 py-2 text-sm outline-none focus:border-arena-red"
              >
                {Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-arena-text-muted" htmlFor="event-arena">
                Arena
              </label>
              <input
                id="event-arena"
                {...register('arena')}
                placeholder="Ex: Apex"
                className="w-full rounded-md border border-arena-border bg-arena-bg px-3 py-2 text-sm outline-none focus:border-arena-red"
              />
            </div>
            <div>
              <label
                className="mb-1 block text-xs font-medium text-arena-text-muted"
                htmlFor="event-location"
              >
                Local
              </label>
              <input
                id="event-location"
                {...register('location')}
                placeholder="Ex: Las Vegas, EUA"
                className="w-full rounded-md border border-arena-border bg-arena-bg px-3 py-2 text-sm outline-none focus:border-arena-red"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-arena-text-muted" htmlFor="event-status">
              Status
            </label>
            <select
              id="event-status"
              {...register('status')}
              className="w-full rounded-md border border-arena-border bg-arena-bg px-3 py-2 text-sm outline-none focus:border-arena-red"
            >
              {Object.entries(EVENT_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {submitError && <p className="text-xs text-arena-red">{submitError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : event ? 'Salvar' : 'Criar evento'}
            </Button>
          </div>
        </form>
      </Modal>

      {isCropping && sourceFile && (
        <BannerCropDialog file={sourceFile} onCancel={handleCropCancel} onConfirm={handleCropConfirm} />
      )}
    </>
  )
}

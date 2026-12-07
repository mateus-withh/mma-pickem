import { useRef, useState } from 'react'
import { ImagePlus, Link2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { BannerCropDialog } from '@/components/features/events/BannerCropDialog'
import { FighterAvatar } from './FighterAvatar'
import { uploadFighterPhoto, removeFighterPhoto } from '@/services/fighterPhotoService'

const MAX_FILE_BYTES = 15 * 1024 * 1024
const PHOTO_MAX_OUTPUT = 600

interface FighterPhotoFieldProps {
  /** Nome do lutador (para as iniciais e o rótulo). */
  fighterName: string
  label: string
  /** URL atual da foto; vazio/undefined = sem foto. */
  value: string | undefined | null
  /** Devolve a nova URL, ou null quando a foto é removida. */
  onChange: (url: string | null) => void
}

/**
 * Campo de foto do lutador para o formulário da luta (admin).
 * - "Enviar foto": escolhe o arquivo, recorta em quadrado e envia ao Storage.
 * - "Usar link": cola o endereço de uma imagem (guardado como está, sem recorte).
 */
export function FighterPhotoField({ fighterName, label, value, onChange }: FighterPhotoFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [showLink, setShowLink] = useState(false)
  const [linkDraft, setLinkDraft] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handlePick(event: React.ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0]
    event.target.value = ''
    if (!picked) return
    if (!picked.type.startsWith('image/')) return setError('Escolha um arquivo de imagem.')
    if (picked.size > MAX_FILE_BYTES) return setError('A imagem passa de 15 MB. Escolha uma menor.')
    setError(null)
    setFile(picked)
  }

  async function handleCropConfirm(blob: Blob) {
    setFile(null)
    setIsUploading(true)
    setError(null)
    try {
      const previous = value
      const url = await uploadFighterPhoto(blob)
      onChange(url)
      void removeFighterPhoto(previous)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar a foto.')
    } finally {
      setIsUploading(false)
    }
  }

  function handleLinkSave() {
    const url = linkDraft.trim()
    if (!/^https?:\/\/\S+$/i.test(url)) return setError('Cole um link completo, começando com https://')
    setError(null)
    void removeFighterPhoto(value)
    onChange(url)
    setLinkDraft('')
    setShowLink(false)
  }

  function handleRemove() {
    void removeFighterPhoto(value)
    onChange(null)
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-arena-text-muted">{label}</p>
      <div className="flex items-center gap-3">
        <FighterAvatar name={fighterName || '?'} photoUrl={value} size={56} />
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" disabled={isUploading} onClick={() => inputRef.current?.click()}>
            <ImagePlus size={14} /> {isUploading ? 'Enviando...' : value ? 'Trocar foto' : 'Enviar foto'}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setShowLink((open) => !open)}>
            <Link2 size={14} /> Usar link
          </Button>
          {value && (
            <Button type="button" variant="ghost" onClick={handleRemove}>
              <Trash2 size={14} /> Remover
            </Button>
          )}
        </div>
      </div>

      {showLink && (
        <div className="flex gap-2">
          <input
            value={linkDraft}
            onChange={(event) => setLinkDraft(event.target.value)}
            placeholder="https://..."
            className="min-w-0 flex-1 rounded-lg border border-arena-border bg-arena-bg px-3 py-2 text-sm"
          />
          <Button type="button" variant="primary" onClick={handleLinkSave}>
            Salvar
          </Button>
        </div>
      )}

      {error && <p className="text-xs text-arena-red">{error}</p>}

      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handlePick} />

      {file && (
        <BannerCropDialog
          file={file}
          title="Ajustar foto do lutador"
          maxOutput={PHOTO_MAX_OUTPUT}
          onCancel={() => setFile(null)}
          onConfirm={handleCropConfirm}
        />
      )}
    </div>
  )
}

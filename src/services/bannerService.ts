import { supabase } from '@/lib/supabase'
import { compressImage } from '@/utils/image'

const BUCKET = 'event-banners'

/** Comprime a imagem, envia para o Storage e devolve a URL pública. Só o admin consegue enviar. */
export async function uploadEventBanner(file: File): Promise<string> {
  const blob = await compressImage(file)
  const extension = blob.type === 'image/webp' ? 'webp' : 'jpg'
  // Nome aleatório: cada upload vira uma URL nova (sem cache velho ao trocar o banner).
  const path = `${crypto.randomUUID()}.${extension}`

  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: blob.type,
    cacheControl: '31536000',
  })

  if (error) {
    if (error.message.toLowerCase().includes('row-level security')) {
      throw new Error('Apenas o administrador pode enviar banners.')
    }
    throw new Error(error.message)
  }

  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

/** Apaga o arquivo de um banner a partir da URL pública. Melhor esforço: nunca lança erro. */
export async function removeEventBanner(url: string | undefined): Promise<void> {
  if (!url) return
  try {
    const marker = `/object/public/${BUCKET}/`
    const index = url.indexOf(marker)
    if (index === -1) return
    const path = decodeURIComponent(url.slice(index + marker.length).split('?')[0])
    await supabase.storage.from(BUCKET).remove([path])
  } catch {
    // arquivo órfão no Storage não afeta o app
  }
}

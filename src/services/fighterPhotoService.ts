import { supabase } from '@/lib/supabase'

const BUCKET = 'fighter-photos'

/** Envia a foto (já recortada no editor) para o Storage e devolve a URL pública. Só o admin consegue enviar. */
export async function uploadFighterPhoto(blob: Blob): Promise<string> {
  const extension = blob.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `${crypto.randomUUID()}.${extension}`

  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: blob.type,
    cacheControl: '31536000',
  })

  if (error) {
    if (error.message.toLowerCase().includes('row-level security')) {
      throw new Error('Apenas o administrador pode enviar fotos.')
    }
    throw new Error(error.message)
  }

  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

/** Apaga o arquivo a partir da URL pública. Só mexe em fotos do nosso bucket; links externos são ignorados. Nunca lança erro. */
export async function removeFighterPhoto(url: string | undefined | null): Promise<void> {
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

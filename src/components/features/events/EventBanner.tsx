import { useState } from 'react'

interface EventBannerProps {
  url?: string
}

/**
 * Banner no topo de um card com padding p-5 (as margens negativas fazem a imagem
 * ocupar a largura toda). O card precisa ter `overflow-hidden` para arredondar os cantos.
 */
export function EventBanner({ url }: EventBannerProps) {
  const [failed, setFailed] = useState(false)

  if (!url || failed) return null

  return (
    <img
      src={url}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className="-mx-5 -mt-5 mb-4 block aspect-[16/7] w-[calc(100%+2.5rem)] max-w-none object-cover"
    />
  )
}

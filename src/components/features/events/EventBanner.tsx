import { useState } from 'react'

interface EventBannerProps {
  url?: string
  /**
   * "top": no topo de um card com padding p-5 (margens negativas ocupam a largura toda;
   * o card precisa de `overflow-hidden`).
   * "side": como primeiro filho de um container `md:flex` — no celular fica no topo, no
   * computador fica ao lado do texto.
   */
  variant?: 'top' | 'side'
}

const VARIANT_CLASSES = {
  top: '-mx-5 -mt-5 mb-4 block aspect-square w-[calc(100%+2.5rem)] max-w-none object-cover',
  side: 'block aspect-square w-full object-cover md:w-64 md:shrink-0 md:self-start',
}

/** Banner quadrado (1:1). Some sozinho se não houver imagem ou se ela falhar ao carregar. */
export function EventBanner({ url, variant = 'top' }: EventBannerProps) {
  const [failed, setFailed] = useState(false)

  if (!url || failed) return null

  return (
    <img
      src={url}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className={VARIANT_CLASSES[variant]}
    />
  )
}

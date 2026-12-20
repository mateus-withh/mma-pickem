const FORMAT = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })

/** "agora", "há 5 minutos", "há 2 horas", "ontem", "há 3 dias" — e a data a partir de uma semana. */
export function formatRelativeTime(iso: string, now = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000)
  const abs = Math.abs(seconds)

  if (abs < 45) return 'agora'
  if (abs < 3600) return FORMAT.format(Math.round(seconds / 60), 'minute')
  if (abs < 86400) return FORMAT.format(Math.round(seconds / 3600), 'hour')
  if (abs < 7 * 86400) return FORMAT.format(Math.round(seconds / 86400), 'day')
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

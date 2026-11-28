import type { MmaEvent } from '@/types/event'

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/

const MONTHS_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
const MONTHS_LONG = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

/**
 * Datas "AAAA-MM-DD" (o que o formulário grava) são interpretadas no fuso LOCAL.
 * Com `new Date('2026-11-14')` o JavaScript usa UTC e, no Brasil, o dia apareceria
 * como 13/11.
 */
export function parseEventDate(value: string): Date {
  const match = DATE_ONLY.exec(value)
  if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return new Date(value)
}

export function startOfToday(now: Date = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

export function formatEventDate(value: string, style: 'short' | 'long' = 'short'): string {
  return parseEventDate(value).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: style === 'long' ? 'long' : 'short',
    year: 'numeric',
  })
}

/** "2026-11" — chave usada para agrupar eventos por mês. */
export function monthKey(value: string): string {
  const date = parseEventDate(value)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

/** "Nov/26" */
export function monthShortLabel(key: string): string {
  const [year, month] = key.split('-')
  return `${MONTHS_SHORT[Number(month) - 1]}/${year.slice(2)}`
}

/** "Novembro de 2026" */
export function monthLongLabel(key: string): string {
  const [year, month] = key.split('-')
  return `${MONTHS_LONG[Number(month) - 1]} de ${year}`
}

/**
 * Separa os eventos que ainda estão "em jogo":
 *  - em andamento: status "Em andamento", ou evento não finalizado cuja data já passou
 *    (continua aqui até o admin finalizar, para ninguém perder apostas pendentes de vista);
 *  - próximos: o restante dos não finalizados, do mais perto para o mais distante.
 */
export function groupActiveEvents(
  events: MmaEvent[],
  now: Date = new Date(),
): { inProgress: MmaEvent[]; upcoming: MmaEvent[] } {
  const today = startOfToday(now).getTime()
  const active = events.filter((event) => event.status !== 'FINISHED')
  const isInProgress = (event: MmaEvent) =>
    event.status === 'IN_PROGRESS' || parseEventDate(event.date).getTime() < today

  const time = (event: MmaEvent) => parseEventDate(event.date).getTime()

  return {
    inProgress: active.filter(isInProgress).sort((a, b) => time(b) - time(a)),
    upcoming: active.filter((event) => !isInProgress(event)).sort((a, b) => time(a) - time(b)),
  }
}

/** Contagem regressiva em dias (o evento guarda só a data, sem horário). */
export function formatCountdown(value: string, now: Date = new Date()): string {
  const days = Math.round((parseEventDate(value).getTime() - startOfToday(now).getTime()) / 86_400_000)
  if (Number.isNaN(days)) return ''
  if (days > 1) return `Faltam ${days} dias`
  if (days === 1) return 'É amanhã'
  if (days === 0) return 'É hoje!'
  return 'Já começou'
}

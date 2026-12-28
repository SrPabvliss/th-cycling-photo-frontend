import type { IResponseRules } from '../types/raffle-enums'
import type { IRaffleWinner } from '../types/responses/raffle-winners.response'
import { formatRaffleDayMonth, formatRaffleTime, fullName, shortName } from './raffle-format.utils'
import { formatResponseDuration, formatTimeLeft } from './response-clock.utils'

/** `2 ene, 20:00` */
export function formatDeadline(d: Date): string {
  return `${formatRaffleDayMonth(d)}, ${formatRaffleTime(d)}`
}

const HEADLINE: Record<IResponseRules['window'], (rules: IResponseRules, until: string) => string> =
  {
    during_live: (rules) =>
      `Tienen ${formatResponseDuration(rules.minutes)} para responder durante el directo. Si no, el premio se vuelve a sortear en vivo.`,
    after_live: (rules, until) =>
      `Tienen ${formatResponseDuration(rules.minutes)} para responder${until ? `, hasta el ${until}` : ''}. Si no, el premio pasa al suplente.`,
    manual: () =>
      'Este sorteo no tiene plazo para responder. Si alguien no reclama su premio, tú decides qué hacer.',
  }

/**
 * The line under «Ganadores» (board NR-Ganadores). The date goes in only when every holder still
 * waiting has the same one, as after the stream.
 */
export function winnersHeadline(rows: IRaffleWinner[]): string {
  const rules = rows[0]?.response
  if (!rules) return ''
  const deadlines = new Set(
    rows
      .filter((r) => r.winner?.deadlineAt && !r.winner.respondedAt)
      .map((r) => formatDeadline(r.winner!.deadlineAt!)),
  )
  return HEADLINE[rules.window](rules, deadlines.size === 1 ? [...deadlines][0]! : '')
}

/** The holder has a clock on that has not run out, and has not answered. */
export function isWaiting(row: IRaffleWinner, nowMs: number): boolean {
  const w = row.winner
  return !!w?.deadlineAt && !w.respondedAt && w.deadlineAt.getTime() > nowMs
}

/** The holder did not answer in time and nobody marked an answer. */
export function isOverdue(row: IRaffleWinner, nowMs: number): boolean {
  const w = row.winner
  return !!w?.deadlineAt && !w.respondedAt && w.deadlineAt.getTime() <= nowMs
}

/**
 * «Pasar al suplente N»: after the stream, when the holder did not answer in time or the prize
 * could not be delivered, and an alternate is still waiting. The next one keeps its stable rank.
 */
export function nextAlternate(row: IRaffleWinner, nowMs: number) {
  if (row.response.window !== 'after_live' || !row.winner || row.winner.respondedAt) return null
  const due = row.prize.status === 'undeliverable' || isOverdue(row, nowMs)
  return due ? (row.alternates[0] ?? null) : null
}

/** The row's second line: ticket and place, the alternates, or whose place the alternate took. */
export function winnerRowLine(row: IRaffleWinner): string {
  const w = row.winner
  if (!w) return ''
  if (w.isAlternate) {
    const before = row.released[row.released.length - 1]
    return [
      w.alternateRank ? `Suplente ${w.alternateRank}` : 'Suplente',
      `ticket ${w.ticketNumber}`,
      before ? `${shortName(before.firstName, before.lastName)} no respondió` : null,
    ]
      .filter(Boolean)
      .join(' · ')
  }
  if (row.alternates.length) {
    const names = row.alternates.map((a) => fullName(a.firstName, a.lastName)).join(', ')
    return `Ticket ${w.ticketNumber} · ${row.alternates.length === 1 ? 'Suplente' : 'Suplentes'}: ${names}`
  }
  return [`Ticket ${w.ticketNumber}`, w.place].filter(Boolean).join(' · ')
}

/** «Por contactar · quedan 41 h» while the holder still has time and nobody has written yet. */
export function statusSuffix(row: IRaffleWinner, nowMs: number): string {
  if (row.prize.status !== 'to_contact' || !isWaiting(row, nowMs)) return ''
  return ` · ${formatTimeLeft(row.winner!.deadlineAt!.getTime() - nowMs)}`
}

/** «Responde hasta»: `2 ene, 20:00 · quedan 41 h`. */
export function deadlineLine(deadlineAt: Date, nowMs: number): string {
  return `${formatDeadline(deadlineAt)} · ${formatTimeLeft(deadlineAt.getTime() - nowMs)}`
}

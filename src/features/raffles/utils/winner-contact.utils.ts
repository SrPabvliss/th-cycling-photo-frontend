import { buildWhatsAppNumber } from '@/shared/utils/phone.utils'

import { PRIZE_STATUS_LABEL } from '../constants/raffle-copy'
import type { PrizeStatus } from '../types/raffle-enums'
import type { IRaffleWinnerNote } from '../types/responses/raffle-winners.response'
import { formatRaffleDateTime, shortName } from './raffle-format.utils'

export interface IWinnerMessageInput {
  firstName: string
  prizeName: string
  raffleName: string
  ticketNumber: number
}

/** The message both contact buttons open already written (board Ganadores). */
export function winnerMessage(w: IWinnerMessageInput): string {
  return `Hola ${w.firstName.trim()}, te escribimos de Titan TV. Ganaste ${w.prizeName} en el sorteo «${w.raffleName}» con el ticket ${w.ticketNumber}. Escríbenos para coordinar la entrega.`
}

export function winnerMailSubject(
  w: Pick<IWinnerMessageInput, 'prizeName' | 'raffleName'>,
): string {
  return `Ganaste ${w.prizeName} en el sorteo «${w.raffleName}»`
}

/** `https://wa.me/<digits>?text=<message>`: the number in E.164 without the plus nor spaces. */
export function winnerWhatsAppUrl(phone: string, message: string): string {
  const digits = (buildWhatsAppNumber(phone.trim()) || phone).replace(/\D/g, '')
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}

export function winnerMailto(email: string, subject: string, message: string): string {
  return `mailto:${email.trim()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`
}

export interface IFollowUpEntry {
  when: string
  what: string
}

const STATUS_LABEL = PRIZE_STATUS_LABEL as Record<string, string>

export interface IFollowUpWinner {
  wonAt: Date
  isAlternate?: boolean
  alternateRank?: number | null
}

export interface IFollowUpReleased {
  firstName: string
  lastName: string
  releasedAt: Date
}

/**
 * «Seguimiento»: the win first, then every note oldest first; a status note shows its label.
 * After the stream the server writes the «no respondió» notes itself; during the stream the
 * released holders are added here, since the prize was spun again.
 */
export function followUpLog(
  winner: IFollowUpWinner,
  notes: Pick<IRaffleWinnerNote, 'text' | 'isStatusChange' | 'createdAt'>[],
  redrawn: IFollowUpReleased[] = [],
): IFollowUpEntry[] {
  const entries = [
    ...notes.map((note) => ({
      at: note.createdAt,
      what: note.isStatusChange
        ? `Estado: ${STATUS_LABEL[note.text as PrizeStatus] ?? note.text}`
        : note.text,
    })),
    ...redrawn.map((r) => ({
      at: r.releasedAt,
      what: `${shortName(r.firstName, r.lastName)} no respondió · se sorteó de nuevo`,
    })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime())
  const first = winner.isAlternate
    ? `Salió de suplente${winner.alternateRank ? ` ${winner.alternateRank}` : ''} en vivo`
    : 'Ganó en vivo'
  return [
    { when: formatRaffleDateTime(winner.wonAt), what: first },
    ...entries.map((e) => ({ when: formatRaffleDateTime(e.at), what: e.what })),
  ]
}

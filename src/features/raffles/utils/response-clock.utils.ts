import type { IResponseRules } from '../types/raffle-enums'
import { formatCount } from './raffle-format.utils'

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const MINUTES_PER_HOUR = 60
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR
/** From this much time left the winners page counts in days instead of hours. */
const DAYS_FROM_HOURS = 72

/** This device's clock moved to the server's: the clocks never trust the device alone. */
export function serverNow(deviceNowMs: number, offsetMs: number): number {
  return deviceNowMs + offsetMs
}

export interface IResponseClock {
  /** Never below 0. */
  remainingMs: number
  /** Share of the time still left, from 1 down to 0. */
  left: number
  expired: boolean
  /** `7:12`, `1:05:00`; `0:00` once it ran out. */
  label: string
}

/** `7:12`; with an hour or more `1:05:00`. Seconds round up, so `0:00` only shows at the end. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / SECOND))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = String(total % 60).padStart(2, '0')
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`
}

export function responseClock(deadlineAt: Date, minutes: number, nowMs: number): IResponseClock {
  const remainingMs = Math.max(0, deadlineAt.getTime() - nowMs)
  const totalMs = Math.max(1, minutes) * MINUTE
  return {
    remainingMs,
    left: Math.min(1, remainingMs / totalMs),
    expired: remainingMs === 0,
    label: formatClock(remainingMs),
  }
}

/** `quedan 41 h`, `quedan 5 días`, `quedan 35 min`; `se acabó el tiempo` once it ran out. */
export function formatTimeLeft(ms: number): string {
  if (ms <= 0) return 'se acabó el tiempo'
  if (ms < HOUR) return `quedan ${Math.max(1, Math.ceil(ms / MINUTE))} min`
  const hours = Math.floor(ms / HOUR)
  if (hours < DAYS_FROM_HOURS) return `quedan ${hours} h`
  const days = Math.floor(hours / 24)
  return `quedan ${days} días`
}

/** `10 min`, `1 hora`, `48 horas`, `2 días`, `1 h 30 min`. */
export function formatResponseDuration(minutes: number): string {
  if (minutes < MINUTES_PER_HOUR) return `${formatCount(minutes)} min`
  // Up to three days reads in hours, like the clock of the winners page: `48 horas`.
  if (minutes % MINUTES_PER_DAY === 0 && minutes >= DAYS_FROM_HOURS * MINUTES_PER_HOUR) {
    const days = minutes / MINUTES_PER_DAY
    return `${formatCount(days)} ${days === 1 ? 'día' : 'días'}`
  }
  if (minutes % MINUTES_PER_HOUR === 0) {
    const hours = minutes / MINUTES_PER_HOUR
    return `${formatCount(hours)} ${hours === 1 ? 'hora' : 'horas'}`
  }
  return `${Math.floor(minutes / MINUTES_PER_HOUR)} h ${minutes % MINUTES_PER_HOUR} min`
}

const RULES_SUMMARY: Record<IResponseRules['window'], (rules: IResponseRules) => string> = {
  during_live: (rules) =>
    `Durante el directo · ${formatResponseDuration(rules.minutes)} para responder · si no, se vuelve a sortear en vivo`,
  after_live: (rules) =>
    `Después del directo · ${formatResponseDuration(rules.minutes)} para responder · ${rules.alternatesPerPrize} ${rules.alternatesPerPrize === 1 ? 'suplente' : 'suplentes'} por premio`,
  manual: () => 'No hacer nada · sin plazo ni suplentes · el organizador decide después',
}

export interface IResponseBreakdown {
  title: string
  rows: { key: string; value: string }[]
}

const alternatesLabel = (count: number) => (count === 1 ? '1 por premio' : `${count} por premio`)

const RULES_BREAKDOWN: Record<
  IResponseRules['window'],
  (rules: IResponseRules) => IResponseBreakdown
> = {
  during_live: (rules) => ({
    title: 'Durante el directo',
    rows: [
      { key: 'Plazo para responder', value: formatResponseDuration(rules.minutes) },
      { key: 'Si se acaba el plazo', value: 'Se vuelve a sortear en vivo' },
      { key: 'Suplentes', value: 'Ninguno' },
    ],
  }),
  after_live: (rules) => ({
    title: 'Después del directo',
    rows: [
      { key: 'Plazo para responder', value: formatResponseDuration(rules.minutes) },
      { key: 'Si se acaba el plazo', value: 'Pasa al suplente' },
      { key: 'Suplentes', value: alternatesLabel(rules.alternatesPerPrize) },
    ],
  }),
  manual: () => ({
    title: 'No hacer nada',
    rows: [
      { key: 'Plazo para responder', value: 'Sin plazo' },
      { key: 'Suplentes', value: 'Ninguno' },
      { key: 'Quién decide', value: 'Tú, después del directo' },
    ],
  }),
}

/** The same rule as rows, for the detail: a title and one fact per line. */
export function responseRulesBreakdown(rules: IResponseRules): IResponseBreakdown {
  return RULES_BREAKDOWN[rules.window](rules)
}

/** The «Si no responde» line of the review step, the detail and the record. */
export function responseRulesSummary(rules: IResponseRules): string {
  return RULES_SUMMARY[rules.window](rules)
}

/**
 * Where a prize holder stands. `won`: a holder without a clock (an older raffle).
 * `waiting`: the clock runs. `expired`: it ran out and nobody marked an answer.
 */
export type HolderState = 'none' | 'won' | 'waiting' | 'expired' | 'responded'

export interface IHolderLike {
  deadlineAt: Date | null
  respondedAt: Date | null
}

export interface IHolderStatus {
  state: HolderState
  clock: IResponseClock | null
}

export function holderStatus(
  holder: IHolderLike | null | undefined,
  minutes: number,
  nowMs: number,
): IHolderStatus {
  if (!holder) return { state: 'none', clock: null }
  if (holder.respondedAt) return { state: 'responded', clock: null }
  if (!holder.deadlineAt) return { state: 'won', clock: null }
  const clock = responseClock(holder.deadlineAt, minutes, nowMs)
  return { state: clock.expired ? 'expired' : 'waiting', clock }
}

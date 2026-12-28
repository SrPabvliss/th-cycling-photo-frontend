/**
 * Geometry of the live wheel. The server picks the ticket; these helpers only say how far the
 * wheel turns to land it under the pointer at 12 o'clock, and how each slice is drawn.
 */
export const SPIN_MS = 6000
export const SUSPENSE_MS = 2200
export const FLASH_MS = 2000
export const SPIN_TURNS = 5

/** Radius of the slices inside the `-270 -270 540 540` view box. */
export const WHEEL_RADIUS = 258

export type SliceState = 'on' | 'gone' | 'hit'

const mod = (a: number, m: number) => ((a % m) + m) % m

/** Clockwise rotation in degrees that lands `ticketNumber` under the top pointer. jitter in [-1, 1]. */
export function wheelTargetRotation(
  from: number,
  ticketNumber: number,
  total: number,
  jitter: number,
  turns = SPIN_TURNS,
): number {
  const slice = 360 / total
  const target = mod(-(ticketNumber - 0.5) * slice + jitter * 0.3 * slice, 360)
  return from + turns * 360 + mod(target - mod(from, 360), 360)
}

/** The ticket whose slice sits under the top pointer at `rotation`. */
export function ticketUnderPointer(rotation: number, total: number): number {
  return 1 + Math.min(total - 1, Math.floor(mod(-rotation, 360) / (360 / total)))
}

/** Rotation that rests the pointer on the middle of `ticketNumber`. */
export function restingRotation(ticketNumber: number, total: number): number {
  return mod(-(ticketNumber - 0.5) * (360 / total), 360)
}

export const easeOutQuart = (t: number) => 1 - (1 - t) ** 4

/** Every how many numbers a label is drawn, so the wheel never shows more than ~48 of them. */
export function labelStep(total: number): number {
  return [1, 2, 5, 10, 20, 25, 50, 100].find((s) => total / s <= 48) ?? 100
}

/** Ticket numbers that carry a label: 1 and every `labelStep(total)`-th number. */
export function labelledTickets(total: number): number[] {
  const step = labelStep(total)
  const out = total >= 1 ? [1] : []
  for (let n = step; n <= total; n += step) if (n !== 1) out.push(n)
  return out
}

/** Index 0 is ticket 1. The ticket that just came out is drawn as hit, never as gone. */
export function sliceStates(total: number, pool: number[], hit: number | null): SliceState[] {
  const on = new Set(pool)
  return Array.from({ length: total }, (_, i) => {
    const n = i + 1
    if (n === hit) return 'hit'
    return on.has(n) ? 'on' : 'gone'
  })
}

/** Centre angle of a slice, clockwise from 12 o'clock, in degrees. */
export function sliceCenterAngle(index: number, total: number): number {
  return (index + 0.5) * (360 / total)
}

const point = (deg: number, r: number) => {
  const rad = (deg * Math.PI) / 180
  return `${(r * Math.sin(rad)).toFixed(2)} ${(-r * Math.cos(rad)).toFixed(2)}`
}

/** `M0 0 L… A… Z` of one slice, starting at 12 o'clock and going clockwise. */
export function slicePath(index: number, total: number, radius: number): string {
  if (total <= 1) {
    // A single ticket is the whole disc: two half arcs, a single arc would close on itself.
    return `M0 ${-radius} A${radius} ${radius} 0 1 1 0 ${radius} A${radius} ${radius} 0 1 1 0 ${-radius} Z`
  }
  const slice = 360 / total
  const a0 = index * slice
  const a1 = (index + 1) * slice
  const large = slice > 180 ? 1 : 0
  return `M0 0 L${point(a0, radius)} A${radius} ${radius} 0 ${large} 1 ${point(a1, radius)} Z`
}

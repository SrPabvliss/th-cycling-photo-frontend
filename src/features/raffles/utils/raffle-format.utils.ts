/**
 * Dates and counts of the raffles screens. Every instant is shown in Ecuador time, whatever the
 * zone of the machine, with short Spanish months without the trailing dot (`31 dic 2026, 20:00`).
 */
const ECUADOR_ZONE = 'America/Guayaquil'

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

const WEEKDAYS: Record<string, string> = {
  Sunday: 'Domingo',
  Monday: 'Lunes',
  Tuesday: 'Martes',
  Wednesday: 'Miércoles',
  Thursday: 'Jueves',
  Friday: 'Viernes',
  Saturday: 'Sábado',
}

const ECUADOR_PARTS = new Intl.DateTimeFormat('en-US', {
  timeZone: ECUADOR_ZONE,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  weekday: 'long',
  hourCycle: 'h23',
})

interface IEcuadorParts {
  year: number
  month: number
  day: number
  hour: string
  minute: string
  weekday: string
}

function ecuadorParts(d: Date): IEcuadorParts {
  const parts = Object.fromEntries(ECUADOR_PARTS.formatToParts(d).map((p) => [p.type, p.value]))
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: parts.hour === '24' ? '00' : (parts.hour ?? '00'),
    minute: parts.minute ?? '00',
    weekday: parts.weekday ?? '',
  }
}

function dayParts(day: string): { year: number; month: number; day: number } {
  const [year, month, date] = day.split('-').map(Number)
  return { year: year ?? 0, month: month ?? 1, day: date ?? 1 }
}

function monthName(month: number): string {
  return MONTHS[month - 1] ?? ''
}

/** `31 dic 2026, 20:00` */
export function formatRaffleDateTime(d: Date): string {
  const p = ecuadorParts(d)
  return `${p.day} ${monthName(p.month)} ${p.year}, ${p.hour}:${p.minute}`
}

/** `25 dic 2026` for a calendar day `YYYY-MM-DD`. */
export function formatRaffleDay(day: string): string {
  const p = dayParts(day)
  return `${p.day} ${monthName(p.month)} ${p.year}`
}

/** `27 may 2026`: the Ecuador calendar day of an instant. */
export function formatRaffleDate(d: Date): string {
  const p = ecuadorParts(d)
  return `${p.day} ${monthName(p.month)} ${p.year}`
}

/** `25 dic`: a calendar day `YYYY-MM-DD` or an instant (in Ecuador), without the year. */
export function formatRaffleDayMonth(value: string | Date): string {
  const p = typeof value === 'string' ? dayParts(value) : ecuadorParts(value)
  return `${p.day} ${monthName(p.month)}`
}

/** `del 1 ene al 25 dic 2026`; the year goes on both ends when they differ. */
export function formatRafflePeriod(from: string, to: string): string {
  const a = dayParts(from)
  const b = dayParts(to)
  const start = a.year === b.year ? `${a.day} ${monthName(a.month)}` : formatRaffleDay(from)
  return `del ${start} al ${formatRaffleDay(to)}`
}

/** `29–30 ago 2026`, `1 ene – 25 dic 2026`, `28 dic 2026 – 2 ene 2027`, `15 nov 2026`. */
export function formatRaffleDayRange(from: string, to: string): string {
  if (from === to) return formatRaffleDay(from)
  const a = dayParts(from)
  const b = dayParts(to)
  if (a.year !== b.year) return `${formatRaffleDay(from)} – ${formatRaffleDay(to)}`
  if (a.month !== b.month) return `${a.day} ${monthName(a.month)} – ${formatRaffleDay(to)}`
  return `${a.day}–${formatRaffleDay(to)}`
}

/** `20:03` */
export function formatRaffleTime(d: Date): string {
  const p = ecuadorParts(d)
  return `${p.hour}:${p.minute}`
}

export interface IWeekdayParts {
  weekday: string
  day: string
  monthYear: string
  time: string
}

/** `{ weekday: 'Jueves', day: '31', monthYear: 'Dic 2026', time: '20:00' }` */
export function formatWeekdayParts(d: Date): IWeekdayParts {
  const p = ecuadorParts(d)
  const month = monthName(p.month)
  return {
    weekday: WEEKDAYS[p.weekday] ?? p.weekday,
    day: String(p.day),
    monthYear: `${month.charAt(0).toUpperCase()}${month.slice(1)} ${p.year}`,
    time: `${p.hour}:${p.minute}`,
  }
}

/** Calendar days from `now` to `d`, both counted in Ecuador (0 = today, negative = past). */
export function daysUntil(d: Date, now: Date): number {
  const a = ecuadorParts(now)
  const b = ecuadorParts(d)
  return Math.round(
    (Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86_400_000,
  )
}

/**
 * Buyers sometimes type their name all in lower or upper case ("joselyn orozco").
 * Those get a capital per word; a name typed with mixed case ("de la Torre") stays as typed.
 */
export function displayName(name: string): string {
  const trimmed = name.trim().replace(/\s+/g, ' ')
  const isOneCase = trimmed === trimmed.toLowerCase() || trimmed === trimmed.toUpperCase()
  if (!isOneCase) return trimmed
  return trimmed
    .toLocaleLowerCase('es')
    .replace(
      /(^|[\s'-])(\p{L})/gu,
      (_, sep: string, ch: string) => sep + ch.toLocaleUpperCase('es'),
    )
}

/** `Daniela M.`: the wheel and the eliminations show the first name and the initial. */
export function shortName(first: string, last: string): string {
  const initial = last.trim().charAt(0)
  const name = displayName(first)
  return initial ? `${name} ${initial.toLocaleUpperCase('es')}.` : name
}

export function fullName(first: string, last: string): string {
  return [displayName(first), displayName(last)].filter(Boolean).join(' ')
}

/** `1.234`: thousands with a dot, also for four digits. */
export function formatCount(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/** `1 ticket`, `207 tickets`, `1.234 tickets`. */
export function plural(n: number, one: string, many: string): string {
  return `${formatCount(n)} ${n === 1 ? one : many}`
}

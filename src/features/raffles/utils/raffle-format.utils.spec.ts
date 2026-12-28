import { afterAll, describe, expect, it } from 'vitest'

import {
  daysUntil,
  formatRaffleDateTime,
  formatRaffleDay,
  formatRaffleDayRange,
  formatRafflePeriod,
  formatRaffleTime,
  formatWeekdayParts,
  plural,
  shortName,
  displayName,
  fullName,
} from './raffle-format.utils'

// A laptop set to another zone must still read Ecuador time.
const previousZone = process.env.TZ
process.env.TZ = 'Asia/Tokyo'

afterAll(() => {
  process.env.TZ = previousZone
})

describe('raffle-format.utils', () => {
  it('formats instants in Ecuador time whatever the machine zone', () => {
    const instant = new Date('2027-01-01T01:00:00Z')
    expect(formatRaffleDateTime(instant)).toBe('31 dic 2026, 20:00')
    expect(formatRaffleTime(instant)).toBe('20:00')
    expect(formatWeekdayParts(instant)).toEqual({
      weekday: 'Jueves',
      day: '31',
      monthYear: 'Dic 2026',
      time: '20:00',
    })
  })

  it('formats a calendar day and a period', () => {
    expect(formatRaffleDay('2026-12-25')).toBe('25 dic 2026')
    expect(formatRafflePeriod('2026-01-01', '2026-12-25')).toBe('del 1 ene al 25 dic 2026')
    expect(formatRafflePeriod('2026-12-28', '2027-01-02')).toBe('del 28 dic 2026 al 2 ene 2027')
  })

  it('formats a day range compactly', () => {
    expect(formatRaffleDayRange('2026-08-29', '2026-08-30')).toBe('29–30 ago 2026')
    expect(formatRaffleDayRange('2026-01-01', '2026-12-25')).toBe('1 ene – 25 dic 2026')
    expect(formatRaffleDayRange('2026-11-15', '2026-11-15')).toBe('15 nov 2026')
  })

  it('shortens a name to the first name and the initial', () => {
    expect(shortName('Daniela', 'Mora')).toBe('Daniela M.')
    expect(shortName('Daniela', '')).toBe('Daniela')
    expect(shortName('joselyn', 'orozco')).toBe('Joselyn O.')
  })

  it('capitalizes names typed in one case and keeps mixed case as typed', () => {
    expect(displayName('joselyn orozco')).toBe('Joselyn Orozco')
    expect(displayName('ÁNGEL  ÑAUPARI')).toBe('Ángel Ñaupari')
    expect(displayName("maría-josé o'neil")).toBe("María-José O'Neil")
    expect(displayName('María de la Torre')).toBe('María de la Torre')
    expect(fullName('kevin', 'HERRERA')).toBe('Kevin Herrera')
  })

  it('counts days across midnight in Ecuador', () => {
    // 23:30 on 30 dic in Ecuador (04:30 UTC on the 31st) is still the day before the live.
    const now = new Date('2026-12-31T04:30:00Z')
    const live = new Date('2027-01-01T01:00:00Z')
    expect(daysUntil(live, now)).toBe(1)
    // Half an hour later it is the 31st in Ecuador: the live is today.
    expect(daysUntil(live, new Date('2026-12-31T05:30:00Z'))).toBe(0)
  })

  it('pluralizes with thousands separated by a dot', () => {
    expect(plural(1, 'ticket', 'tickets')).toBe('1 ticket')
    expect(plural(207, 'ticket', 'tickets')).toBe('207 tickets')
    expect(plural(1234, 'ticket', 'tickets')).toBe('1.234 tickets')
  })
})

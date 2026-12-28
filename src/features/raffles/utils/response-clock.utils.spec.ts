import { describe, expect, it } from 'vitest'

import {
  formatClock,
  formatResponseDuration,
  formatTimeLeft,
  holderStatus,
  responseClock,
  responseRulesBreakdown,
  responseRulesSummary,
  serverNow,
} from './response-clock.utils'

const DEADLINE = new Date('2027-01-01T01:10:00.000Z')
const at = (iso: string) => new Date(iso).getTime()

describe('serverNow', () => {
  it('moves the device clock by the offset of the last read', () => {
    expect(serverNow(1_000, 250)).toBe(1_250)
    expect(serverNow(1_000, -400)).toBe(600)
  })
})

describe('formatClock', () => {
  it('counts m:ss, with hours from one hour, and rounds seconds up', () => {
    expect(formatClock(432_000)).toBe('7:12')
    expect(formatClock(431_001)).toBe('7:12')
    expect(formatClock(1_000)).toBe('0:01')
    expect(formatClock(1)).toBe('0:01')
    expect(formatClock(0)).toBe('0:00')
    expect(formatClock(-5_000)).toBe('0:00')
    expect(formatClock(3_900_000)).toBe('1:05:00')
  })
})

describe('responseClock', () => {
  it('says the time left and the share of the bar', () => {
    const clock = responseClock(DEADLINE, 10, at('2027-01-01T01:02:48.000Z'))
    expect(clock).toEqual({ remainingMs: 432_000, left: 0.72, expired: false, label: '7:12' })
  })

  it('is expired at the deadline and after it, never negative', () => {
    expect(responseClock(DEADLINE, 10, DEADLINE.getTime())).toMatchObject({
      expired: true,
      left: 0,
      label: '0:00',
    })
    expect(responseClock(DEADLINE, 10, DEADLINE.getTime() + 60_000).remainingMs).toBe(0)
  })

  it('never fills the bar past full when the server clock runs behind', () => {
    expect(responseClock(DEADLINE, 10, at('2027-01-01T00:50:00.000Z')).left).toBe(1)
  })
})

describe('holderStatus', () => {
  const now = at('2027-01-01T01:05:00.000Z')

  it('knows no holder, an old holder without clock, a waiting one and an expired one', () => {
    expect(holderStatus(null, 10, now)).toEqual({ state: 'none', clock: null })
    expect(holderStatus({ deadlineAt: null, respondedAt: null }, 10, now).state).toBe('won')
    expect(holderStatus({ deadlineAt: DEADLINE, respondedAt: null }, 10, now)).toMatchObject({
      state: 'waiting',
      clock: { label: '5:00' },
    })
    expect(
      holderStatus({ deadlineAt: DEADLINE, respondedAt: null }, 10, DEADLINE.getTime()).state,
    ).toBe('expired')
  })

  it('an answer wins over the clock, also a late one', () => {
    const late = { deadlineAt: DEADLINE, respondedAt: new Date('2027-01-01T01:12:00.000Z') }
    expect(holderStatus(late, 10, at('2027-01-01T01:20:00.000Z'))).toEqual({
      state: 'responded',
      clock: null,
    })
  })
})

describe('formatTimeLeft', () => {
  it('counts minutes, hours and from three days on, days', () => {
    expect(formatTimeLeft(35 * 60_000)).toBe('quedan 35 min')
    expect(formatTimeLeft(20_000)).toBe('quedan 1 min')
    expect(formatTimeLeft(41 * 3_600_000 + 59 * 60_000)).toBe('quedan 41 h')
    expect(formatTimeLeft(5 * 86_400_000)).toBe('quedan 5 días')
    expect(formatTimeLeft(0)).toBe('se acabó el tiempo')
  })
})

describe('formatResponseDuration and responseRulesSummary', () => {
  it('reads the minutes as min, hours or days', () => {
    expect(formatResponseDuration(10)).toBe('10 min')
    expect(formatResponseDuration(60)).toBe('1 hora')
    expect(formatResponseDuration(2880)).toBe('48 horas')
    expect(formatResponseDuration(2160)).toBe('36 horas')
    expect(formatResponseDuration(1440)).toBe('24 horas')
    expect(formatResponseDuration(4320)).toBe('3 días')
    expect(formatResponseDuration(90)).toBe('1 h 30 min')
  })

  it('writes the review, detail and record line of both settings', () => {
    expect(
      responseRulesSummary({ window: 'during_live', minutes: 10, alternatesPerPrize: 0 }),
    ).toBe('Durante el directo · 10 min para responder · si no, se vuelve a sortear en vivo')
    expect(
      responseRulesSummary({ window: 'after_live', minutes: 2880, alternatesPerPrize: 1 }),
    ).toBe('Después del directo · 48 horas para responder · 1 suplente por premio')
    expect(
      responseRulesSummary({ window: 'after_live', minutes: 2820, alternatesPerPrize: 2 }),
    ).toBe('Después del directo · 47 horas para responder · 2 suplentes por premio')
  })
})

describe('responseRulesBreakdown', () => {
  it('splits each rule into a title and one fact per row', () => {
    expect(
      responseRulesBreakdown({ window: 'manual', minutes: 10, alternatesPerPrize: 0 }),
    ).toEqual({
      title: 'No hacer nada',
      rows: [
        { key: 'Plazo para responder', value: 'Sin plazo' },
        { key: 'Suplentes', value: 'Ninguno' },
        { key: 'Quién decide', value: 'Tú, después del directo' },
      ],
    })
    expect(
      responseRulesBreakdown({ window: 'after_live', minutes: 2880, alternatesPerPrize: 2 }).rows,
    ).toContainEqual({ key: 'Suplentes', value: '2 por premio' })
    expect(
      responseRulesBreakdown({ window: 'during_live', minutes: 10, alternatesPerPrize: 0 }).rows[0],
    ).toEqual({ key: 'Plazo para responder', value: '10 min' })
  })
})

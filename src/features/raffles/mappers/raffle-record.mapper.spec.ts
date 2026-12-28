import { describe, expect, it } from 'vitest'

import type { IApiRaffleRecord } from '../types/responses/raffle-record.response'
import { toRaffleRecord } from './raffle-record.mapper'

const API: IApiRaffleRecord = {
  raffle: {
    id: 'r1',
    name: 'Sorteo de fin de año 2026',
    scheduledAt: '2027-01-01T01:00:00.000Z',
    frozenAt: '2027-01-01T01:03:00.000Z',
    closedAt: null,
    paidFrom: '2026-01-01',
    paidTo: '2026-12-25',
    allEvents: true,
    eventNames: ['Copa Cotopaxi'],
    includeGifted: false,
    ticketMode: 'per_order',
  },
  tickets: [
    {
      number: 2,
      firstName: 'Andrés',
      lastName: 'Paredes',
      place: null,
      eventName: 'Copa Cotopaxi',
      effectiveAt: '2026-03-02T10:00:00.000Z',
      gifted: false,
    },
    {
      number: 1,
      firstName: 'Daniela',
      lastName: 'Mora',
      place: 'Ambato',
      eventName: 'Copa Cotopaxi',
      effectiveAt: '2026-03-01T10:00:00.000Z',
      gifted: true,
    },
  ],
  rounds: [
    {
      seq: 2,
      createdAt: '2027-01-01T01:05:00.000Z',
      kind: 'prize',
      prizePosition: 1,
      prizeName: 'Bicicleta',
      ticketNumber: 1,
      firstName: 'Daniela',
      lastName: 'Mora',
      place: 'Ambato',
      voidedAt: null,
      voidReason: null,
      voidNote: null,
    },
    {
      seq: 1,
      createdAt: '2027-01-01T01:03:00.000Z',
      kind: 'elimination',
      prizePosition: null,
      prizeName: null,
      ticketNumber: 2,
      firstName: 'Andrés',
      lastName: 'Paredes',
      place: null,
      voidedAt: '2027-01-01T01:04:00.000Z',
      voidReason: 'other',
      voidNote: 'Se cayó la señal',
    },
  ],
  winners: [
    {
      prizePosition: 1,
      prizeName: 'Bicicleta',
      ticketNumber: 1,
      firstName: 'Daniela',
      lastName: 'Mora',
      place: 'Ambato',
    },
  ],
}

describe('toRaffleRecord', () => {
  it('parses dates, keeps nulls and orders tickets and rounds', () => {
    const record = toRaffleRecord(API)
    expect(record.raffle.frozenAt?.toISOString()).toBe('2027-01-01T01:03:00.000Z')
    expect(record.raffle.closedAt).toBeNull()
    expect(record.tickets.map((t) => t.number)).toEqual([1, 2])
    expect(record.tickets[0]?.effectiveAt).toBeInstanceOf(Date)
    expect(record.rounds.map((r) => r.seq)).toEqual([1, 2])
    expect(record.rounds[0]?.voidedAt).toBeInstanceOf(Date)
    expect(record.rounds[0]?.voidNote).toBe('Se cayó la señal')
    expect(record.rounds[1]?.voidedAt).toBeNull()
    expect(record.winners).toHaveLength(1)
  })
})

describe('toRaffleRecord response', () => {
  it('fills the rules and the answer fields of an older server', () => {
    const record = toRaffleRecord(API)
    expect(record.raffle.response).toEqual({
      window: 'during_live',
      minutes: 10,
      alternatesPerPrize: 0,
    })
    expect(record.rounds[0]).toMatchObject({
      alternateRank: null,
      respondedAt: null,
      releasedAt: null,
      releaseReason: null,
    })
    expect(record.winners[0]?.isAlternate).toBe(false)
  })

  it('reads alternates, answers and released rounds', () => {
    const record = toRaffleRecord({
      ...API,
      raffle: {
        ...API.raffle,
        response: { window: 'after_live', minutes: 2880, alternatesPerPrize: 1 },
      },
      rounds: [
        { ...API.rounds[0]!, releasedAt: '2027-01-03T01:05:00.000Z', releaseReason: 'no_response' },
        {
          ...API.rounds[0]!,
          seq: 3,
          kind: 'alternate',
          alternateRank: 1,
          respondedAt: '2027-01-03T10:00:00.000Z',
        },
      ],
      winners: [{ ...API.winners[0]!, isAlternate: true }],
    })
    expect(record.raffle.response.window).toBe('after_live')
    expect(record.rounds[0]?.releasedAt).toBeInstanceOf(Date)
    expect(record.rounds[0]?.releaseReason).toBe('no_response')
    expect(record.rounds[1]).toMatchObject({ kind: 'alternate', alternateRank: 1 })
    expect(record.rounds[1]?.respondedAt).toBeInstanceOf(Date)
    expect(record.winners[0]?.isAlternate).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'

import type { IApiRaffleDetail } from '../types/responses/raffle-detail.response'
import { toRaffleDetail } from './raffle-detail.mapper'

const API: IApiRaffleDetail = {
  id: 'r1',
  name: 'Sorteo de fin de año 2026',
  scheduledAt: '2027-01-01T01:00:00.000Z',
  paidFrom: '2026-01-01',
  paidTo: '2026-12-25',
  allEvents: false,
  eventIds: ['e1', 'e2'],
  includeGifted: true,
  ticketMode: 'per_order',
  status: 'ready',
  editable: true,
  deletable: true,
  frozenAt: null,
  closedAt: null,
  listState: 'updating',
  checkedAt: '2026-12-20T14:14:00.000Z',
  counts: { people: 159, tickets: 207, ticketsToday: 3 },
  ticketsPerPerson: [
    { tickets: 1, people: 120 },
    { tickets: 2, people: 30 },
  ],
  events: [{ id: 'e1', name: 'Copa Cotopaxi', orders: 44 }],
  prizes: [
    {
      id: 'p2',
      position: 2,
      name: 'Casco',
      photoUrl: null,
      status: 'to_contact',
      hasWinner: false,
    },
    {
      id: 'p1',
      position: 1,
      name: 'Bicicleta',
      photoUrl: 'https://cdn.test/raffles/prizes/a.jpg',
      status: 'to_contact',
      hasWinner: false,
    },
  ],
  rounds: { live: 0, liveVoided: 0, rehearsal: 2 },
}

describe('toRaffleDetail', () => {
  it('turns instants into dates and keeps the nulls', () => {
    const detail = toRaffleDetail(API)
    expect(detail.scheduledAt.toISOString()).toBe('2027-01-01T01:00:00.000Z')
    expect(detail.checkedAt).toBeInstanceOf(Date)
    expect(detail.frozenAt).toBeNull()
    expect(detail.closedAt).toBeNull()
  })

  it('parses frozenAt and closedAt when present', () => {
    const detail = toRaffleDetail({
      ...API,
      frozenAt: '2027-01-01T01:03:00.000Z',
      closedAt: '2027-01-01T02:00:00.000Z',
    })
    expect(detail.frozenAt?.toISOString()).toBe('2027-01-01T01:03:00.000Z')
    expect(detail.closedAt?.toISOString()).toBe('2027-01-01T02:00:00.000Z')
  })

  it('maps the arrays and orders the prizes by position', () => {
    const detail = toRaffleDetail(API)
    expect(detail.eventIds).toEqual(['e1', 'e2'])
    expect(detail.ticketsPerPerson).toEqual(API.ticketsPerPerson)
    expect(detail.events).toEqual(API.events)
    expect(detail.prizes.map((p) => p.id)).toEqual(['p1', 'p2'])
    expect(detail.prizes[1]?.photoUrl).toBeNull()
    expect(detail.counts).toEqual({ people: 159, tickets: 207, ticketsToday: 3 })
    expect(detail.rounds).toEqual({ live: 0, liveVoided: 0, rehearsal: 2 })
  })
})

describe('toRaffleDetail response', () => {
  it('fills during_live, 10 minutes and no alternates for an older raffle', () => {
    expect(toRaffleDetail(API).response).toEqual({
      window: 'during_live',
      minutes: 10,
      alternatesPerPrize: 0,
    })
  })

  it('keeps the rules the server sends', () => {
    const response = { window: 'after_live' as const, minutes: 2880, alternatesPerPrize: 2 }
    expect(toRaffleDetail({ ...API, response }).response).toEqual(response)
  })
})

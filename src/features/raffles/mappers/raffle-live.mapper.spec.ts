import { describe, expect, it } from 'vitest'

import type { IApiRaffleLive, IApiRaffleRound } from '../types/responses/raffle-live.response'
import { toRaffleLive, toReleaseResult, toSpinResult } from './raffle-live.mapper'

const ROUND: IApiRaffleRound = {
  id: 'rd1',
  mode: 'rehearsal',
  seq: 1,
  kind: 'elimination',
  prizeId: 'p1',
  ticketNumber: 41,
  firstName: 'Daniela',
  lastName: 'Mora',
  place: null,
  eventName: 'Copa Cotopaxi',
  createdAt: '2027-01-01T01:03:00.000Z',
  voidedAt: null,
  voidReason: null,
  voidNote: null,
}

const API: IApiRaffleLive = {
  id: 'r1',
  name: 'Sorteo de fin de año 2026',
  status: 'ready',
  frozen: false,
  closed: false,
  mode: 'rehearsal',
  stage: {
    mode: 'rehearsal',
    prizeId: 'p1',
    kind: 'elimination',
    showWinners: false,
    resultRoundId: 'rd1',
  },
  prizes: [
    { id: 'p2', position: 2, name: 'Casco', photoUrl: null, winner: null },
    {
      id: 'p1',
      position: 1,
      name: 'Bicicleta',
      photoUrl: 'https://cdn.test/p1.jpg',
      winner: {
        roundId: 'rd0',
        ticketNumber: 7,
        firstName: 'Mateo',
        lastName: 'Paredes',
        place: 'Quito',
      },
    },
  ],
  ticketCount: 207,
  pool: [1, 2, 3, 5],
  poolPeople: 4,
  rounds: [
    ROUND,
    { ...ROUND, id: 'rd2', seq: 2, voidedAt: '2027-01-01T01:05:00.000Z', voidReason: 'accidental' },
  ],
  remoteConnected: false,
  serverTime: '2027-01-01T01:06:00.000Z',
}

describe('toRaffleLive', () => {
  it('parses dates and keeps the pool, the nulls and the prize order', () => {
    const live = toRaffleLive(API)
    expect(live.serverTime).toEqual(new Date('2027-01-01T01:06:00.000Z'))
    expect(live.rounds[0]!.createdAt).toEqual(new Date('2027-01-01T01:03:00.000Z'))
    expect(live.rounds[0]!.voidedAt).toBeNull()
    expect(live.rounds[1]!.voidedAt).toEqual(new Date('2027-01-01T01:05:00.000Z'))
    expect(live.pool).toEqual([1, 2, 3, 5])
    expect(live.prizes.map((p) => p.id)).toEqual(['p1', 'p2'])
    expect(live.prizes[1]!.winner).toBeNull()
    expect(live.prizes[0]!.winner?.ticketNumber).toBe(7)
  })
})

describe('toSpinResult', () => {
  it('maps the round and keeps the stage', () => {
    const result = toSpinResult({
      round: ROUND,
      stage: API.stage,
      poolCount: 206,
      ticketCount: 215,
    })
    expect(result.round.createdAt).toBeInstanceOf(Date)
    expect(result.stage.resultRoundId).toBe('rd1')
    expect(result.poolCount).toBe(206)
    expect(result.ticketCount).toBe(215)
  })
})

describe('toRaffleLive response', () => {
  it('fills the defaults when the server does not send the new fields', () => {
    const live = toRaffleLive(API, new Date('2027-01-01T01:06:00.000Z').getTime())
    expect(live.response).toEqual({ window: 'during_live', minutes: 10, alternatesPerPrize: 0 })
    expect(live.rounds[0]).toMatchObject({
      deadlineAt: null,
      respondedAt: null,
      releasedAt: null,
      releaseReason: null,
    })
    expect(live.prizes[0]!.winner).toMatchObject({
      deadlineAt: null,
      respondedAt: null,
      isAlternate: false,
      alternateRank: null,
    })
    expect(live.prizes[0]!.alternates).toEqual([])
    expect(live.prizes[0]!.released).toEqual([])
    expect(live.clockOffsetMs).toBe(0)
  })

  it('measures the server clock against the device when the read arrives', () => {
    expect(toRaffleLive(API, new Date('2027-01-01T01:05:58.500Z').getTime()).clockOffsetMs).toBe(
      1500,
    )
    expect(toRaffleLive(API, new Date('2027-01-01T01:06:02.000Z').getTime()).clockOffsetMs).toBe(
      -2000,
    )
  })

  it('reads the holder, the waiting alternates by rank and the released holders', () => {
    const live = toRaffleLive({
      ...API,
      response: { window: 'after_live', minutes: 2880, alternatesPerPrize: 2 },
      rounds: [
        {
          ...ROUND,
          kind: 'alternate',
          deadlineAt: '2027-01-03T01:06:00.000Z',
          releasedAt: '2027-01-03T02:00:00.000Z',
          releaseReason: 'no_response',
        },
      ],
      prizes: [
        {
          id: 'p1',
          position: 1,
          name: 'Bicicleta',
          photoUrl: null,
          winner: {
            roundId: 'rd5',
            ticketNumber: 43,
            firstName: 'Camila',
            lastName: 'Torres',
            place: null,
            deadlineAt: '2027-01-05T02:00:00.000Z',
            respondedAt: null,
            isAlternate: true,
            alternateRank: 1,
          },
          alternates: [
            {
              roundId: 'rd7',
              rank: 3,
              ticketNumber: 9,
              firstName: 'Ana',
              lastName: 'Vera',
              place: null,
            },
            {
              roundId: 'rd6',
              rank: 2,
              ticketNumber: 188,
              firstName: 'Joel',
              lastName: 'Naranjo',
              place: null,
            },
          ],
          released: [
            {
              roundId: 'rd2',
              ticketNumber: 107,
              firstName: 'Andrés',
              lastName: 'Salazar',
              releasedAt: '2027-01-03T02:00:00.000Z',
            },
          ],
        },
      ],
    })
    expect(live.response.window).toBe('after_live')
    expect(live.rounds[0]!.deadlineAt).toBeInstanceOf(Date)
    expect(live.rounds[0]!.releaseReason).toBe('no_response')
    expect(live.prizes[0]!.winner).toMatchObject({ isAlternate: true, alternateRank: 1 })
    expect(live.prizes[0]!.winner?.deadlineAt).toBeInstanceOf(Date)
    expect(live.prizes[0]!.alternates.map((a) => a.rank)).toEqual([2, 3])
    expect(live.prizes[0]!.released[0]!.releasedAt).toBeInstanceOf(Date)
  })
})

describe('toReleaseResult', () => {
  it('maps the released round, the stage and the promoted alternate', () => {
    const result = toReleaseResult({
      round: { ...ROUND, releasedAt: '2027-01-01T01:20:00.000Z', releaseReason: 'no_response' },
      stage: { ...API.stage, kind: 'prize', resultRoundId: null },
      promoted: null,
    })
    expect(result.round.releasedAt).toBeInstanceOf(Date)
    expect(result.stage.kind).toBe('prize')
    expect(result.promoted).toBeNull()
  })
})

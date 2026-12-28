import { describe, expect, it } from 'vitest'

import type { IApiRaffleWinner } from '../types/responses/raffle-winners.response'
import { toRaffleWinners } from './raffle-winners.mapper'

const API: IApiRaffleWinner[] = [
  {
    prize: { id: 'p2', position: 2, name: 'Casco', photoUrl: null, status: 'to_contact' },
    winner: null,
    notes: [],
  },
  {
    prize: {
      id: 'p1',
      position: 1,
      name: 'Bicicleta',
      photoUrl: 'https://cdn.test/a.jpg',
      status: 'contacted',
    },
    winner: {
      roundId: 'r3',
      roundSeq: 3,
      wonAt: '2027-01-01T01:14:00.000Z',
      ticketNumber: 146,
      firstName: 'Daniela',
      lastName: 'Mora',
      place: 'Ambato, Tungurahua',
      eventName: 'Copa Cotopaxi',
      email: 'daniela@correo.ec',
      phone: '+593987654321',
      bibNumber: null,
      paidAt: '2026-05-27T15:00:00.000Z',
      ticketNumbers: [146, 12],
    },
    notes: [
      {
        id: 'n1',
        text: 'contacted',
        isStatusChange: true,
        createdAt: '2027-01-01T01:31:00.000Z',
        authorName: 'Franklin T.',
      },
    ],
  },
]

describe('toRaffleWinners', () => {
  it('orders by prize position, parses dates and keeps a row without winner', () => {
    const rows = toRaffleWinners(API)
    expect(rows.map((r) => r.prize.id)).toEqual(['p1', 'p2'])
    expect(rows[0]?.winner?.wonAt.toISOString()).toBe('2027-01-01T01:14:00.000Z')
    expect(rows[0]?.winner?.paidAt).toBeInstanceOf(Date)
    expect(rows[0]?.winner?.bibNumber).toBeNull()
    expect(rows[0]?.winner?.ticketNumbers).toEqual([12, 146])
    expect(rows[0]?.notes[0]?.createdAt).toBeInstanceOf(Date)
    expect(rows[1]?.winner).toBeNull()
    expect(rows[1]?.notes).toEqual([])
  })
})

describe('toRaffleWinners response', () => {
  it('fills the holder fields, the lists and the rules of an older server', () => {
    const won = toRaffleWinners(API)[0]!
    expect(won.winner).toMatchObject({
      deadlineAt: null,
      respondedAt: null,
      isAlternate: false,
      alternateRank: null,
    })
    expect(won).toMatchObject({ alternates: [], released: [] })
    expect(won.response).toEqual({ window: 'during_live', minutes: 10, alternatesPerPrize: 0 })
  })

  it('reads the deadline, the answer and the alternates', () => {
    const [, row] = API
    const rows = toRaffleWinners([
      {
        ...row!,
        winner: {
          ...row!.winner!,
          deadlineAt: '2027-01-03T01:14:00.000Z',
          respondedAt: '2027-01-02T10:00:00.000Z',
        },
        alternates: [
          {
            roundId: 'a1',
            rank: 1,
            ticketNumber: 43,
            firstName: 'Camila',
            lastName: 'Torres',
            place: null,
          },
        ],
        released: [],
        response: { window: 'after_live', minutes: 2880, alternatesPerPrize: 1 },
      },
    ])
    expect(rows[0]!.winner?.deadlineAt).toBeInstanceOf(Date)
    expect(rows[0]!.winner?.respondedAt).toBeInstanceOf(Date)
    expect(rows[0]!.alternates[0]!.rank).toBe(1)
    expect(rows[0]!.response.window).toBe('after_live')
  })
})

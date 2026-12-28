import { describe, expect, it } from 'vitest'

import type { IRaffleWinner } from '../types/responses/raffle-winners.response'
import {
  deadlineLine,
  nextAlternate,
  statusSuffix,
  winnerRowLine,
  winnersHeadline,
} from './winner-response.utils'

const DEADLINE = new Date('2027-01-03T01:00:00.000Z')
const BEFORE = new Date('2027-01-01T08:00:00.000Z').getTime()
const AFTER = new Date('2027-01-03T01:00:00.000Z').getTime()

function row(
  over: Partial<IRaffleWinner> = {},
  winner: Partial<NonNullable<IRaffleWinner['winner']>> = {},
): IRaffleWinner {
  return {
    prize: { id: 'p2', position: 2, name: 'Casco', photoUrl: null, status: 'to_contact' },
    winner: {
      roundId: 'r1',
      roundSeq: 5,
      wonAt: new Date('2027-01-01T01:00:00.000Z'),
      ticketNumber: 107,
      firstName: 'Andrés',
      lastName: 'Salazar',
      place: 'Riobamba, Chimborazo',
      eventName: 'Copa Cotopaxi',
      email: null,
      phone: null,
      bibNumber: null,
      photoUrl: null,
      photoFilename: null,
      paidAt: new Date('2026-05-01T15:00:00.000Z'),
      ticketNumbers: [107],
      deadlineAt: DEADLINE,
      respondedAt: null,
      isAlternate: false,
      alternateRank: null,
      ...winner,
    },
    notes: [],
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
    ...over,
  }
}

describe('winnersHeadline', () => {
  it('puts the shared deadline in after the stream', () => {
    expect(winnersHeadline([row(), row()])).toBe(
      'Tienen 48 horas para responder, hasta el 2 ene, 20:00. Si no, el premio pasa al suplente.',
    )
  })

  it('leaves the date out when the holders have different ones', () => {
    const other = row({}, { deadlineAt: new Date('2027-01-04T01:00:00.000Z') })
    expect(winnersHeadline([row(), other])).toBe(
      'Tienen 48 horas para responder. Si no, el premio pasa al suplente.',
    )
  })

  it('says the stream rule during the stream and nothing without rows', () => {
    const during = row({ response: { window: 'during_live', minutes: 10, alternatesPerPrize: 0 } })
    expect(winnersHeadline([during])).toBe(
      'Tienen 10 min para responder durante el directo. Si no, el premio se vuelve a sortear en vivo.',
    )
    expect(winnersHeadline([])).toBe('')
  })
})

describe('nextAlternate', () => {
  it('waits for the deadline, unless the prize cannot be delivered', () => {
    expect(nextAlternate(row(), BEFORE)).toBeNull()
    expect(nextAlternate(row(), AFTER)?.rank).toBe(1)
    const undeliverable = row({ prize: { ...row().prize, status: 'undeliverable' } })
    expect(nextAlternate(undeliverable, BEFORE)?.rank).toBe(1)
  })

  it('never after an answer, without alternates, or during the stream', () => {
    expect(nextAlternate(row({}, { respondedAt: new Date(BEFORE) }), AFTER)).toBeNull()
    expect(nextAlternate(row({ alternates: [] }), AFTER)).toBeNull()
    expect(
      nextAlternate(
        row({ response: { window: 'during_live', minutes: 10, alternatesPerPrize: 0 } }),
        AFTER,
      ),
    ).toBeNull()
  })
})

describe('winnerRowLine and statusSuffix', () => {
  it('lists the alternates, or the place without them', () => {
    expect(winnerRowLine(row())).toBe('Ticket 107 · Suplente: Camila Torres')
    expect(winnerRowLine(row({ alternates: [] }))).toBe('Ticket 107 · Riobamba, Chimborazo')
  })

  it('says whose place a promoted alternate took', () => {
    const promoted = row(
      {
        alternates: [],
        released: [
          {
            roundId: 'r1',
            ticketNumber: 107,
            firstName: 'Andrés',
            lastName: 'Salazar',
            releasedAt: new Date(AFTER),
          },
        ],
      },
      {
        isAlternate: true,
        alternateRank: 1,
        ticketNumber: 43,
        firstName: 'Camila',
        lastName: 'Torres',
      },
    )
    expect(winnerRowLine(promoted)).toBe('Suplente 1 · ticket 43 · Andrés S. no respondió')
  })

  it('adds the hours left to «Por contactar» only while there is time', () => {
    expect(statusSuffix(row(), BEFORE)).toBe(' · quedan 41 h')
    expect(statusSuffix(row(), AFTER)).toBe('')
    expect(statusSuffix(row({ prize: { ...row().prize, status: 'contacted' } }), BEFORE)).toBe('')
  })

  it('writes «Responde hasta»', () => {
    expect(deadlineLine(DEADLINE, BEFORE)).toBe('2 ene, 20:00 · quedan 41 h')
  })
})

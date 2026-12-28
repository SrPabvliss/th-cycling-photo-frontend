import { describe, expect, it } from 'vitest'

import type { IApiRaffleParticipant } from '../types/responses/raffle-participants.response'
import { toRaffleParticipants } from './raffle-participants.mapper'

const API: IApiRaffleParticipant[] = [
  {
    userId: 'u1',
    firstName: 'Daniela',
    lastName: 'Mora',
    place: 'Ambato, Tungurahua',
    email: 'daniela@correo.ec',
    phone: '+593987654321',
    ticketCount: 4,
    ranges: [
      { from: 1, to: 3, gifted: false },
      { from: 6, to: 6, gifted: true },
    ],
  },
  {
    userId: 'u2',
    firstName: 'Josué',
    lastName: 'Cevallos',
    place: null,
    email: null,
    phone: null,
    ticketCount: 1,
    ranges: [{ from: 4, to: 4, gifted: false }],
  },
]

describe('toRaffleParticipants', () => {
  it('maps the rows with their ranges and keeps the nulls', () => {
    const page = toRaffleParticipants(
      API,
      { page: 1, limit: 20, total: 2, totalPages: 1 },
      { page: 1, limit: 20 },
    )
    expect(page.items).toEqual(API)
    expect(page.items[1]?.email).toBeNull()
    expect(page.pagination).toEqual({ page: 1, limit: 20, total: 2, totalPages: 1 })
  })

  it('builds a single page when the response has no pagination', () => {
    const page = toRaffleParticipants(API, undefined, { page: 1, limit: 20 })
    expect(page.pagination).toEqual({ page: 1, limit: 20, total: 2, totalPages: 1 })
  })
})

import { describe, expect, it } from 'vitest'

import type { IApiRaffleListItem } from '../types/responses/raffle-list.response'
import { toRaffleListItems } from './raffle-list.mapper'

const API: IApiRaffleListItem = {
  id: 'r1',
  name: 'Sorteo de fin de año 2026',
  scheduledAt: '2027-01-01T01:00:00.000Z',
  paidFrom: '2026-01-01',
  paidTo: '2026-12-25',
  status: 'ready',
  people: 159,
  tickets: 207,
  prizes: 3,
}

describe('toRaffleListItems', () => {
  it('parses the live instant and keeps the calendar days as strings', () => {
    const [item] = toRaffleListItems([API])
    expect(item?.scheduledAt).toBeInstanceOf(Date)
    expect(item?.scheduledAt.toISOString()).toBe('2027-01-01T01:00:00.000Z')
    expect(item).toMatchObject({
      paidFrom: '2026-01-01',
      paidTo: '2026-12-25',
      status: 'ready',
      people: 159,
      tickets: 207,
      prizes: 3,
    })
  })

  it('maps an empty list', () => {
    expect(toRaffleListItems([])).toEqual([])
  })
})

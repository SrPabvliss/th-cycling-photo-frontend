import { describe, expect, it } from 'vitest'

import { participantGroups } from './participant-groups.utils'

describe('participantGroups', () => {
  it('groups one-per-order tickets in 1, 2 and 3 or more', () => {
    const groups = participantGroups('per_order', [
      { tickets: 1, people: 120 },
      { tickets: 2, people: 30 },
      { tickets: 4, people: 9 },
    ])
    expect(groups.map((g) => g.label)).toEqual([
      'Todas las personas',
      '1 ticket',
      '2 tickets',
      '3 o más',
    ])
    expect(groups.map((g) => g.people)).toEqual([159, 120, 30, 9])
    expect(groups[3]?.minTickets).toBe(3)
    expect(groups[3]?.maxTickets).toBeUndefined()
  })

  it('drops an empty middle group of one-per-photo tickets', () => {
    const groups = participantGroups('per_photo', [
      { tickets: 2, people: 40 },
      { tickets: 12, people: 3 },
    ])
    expect(groups.map((g) => g.label)).toEqual(['Todas las personas', '1 a 4 tickets', '10 o más'])
    expect(groups.map((g) => g.people)).toEqual([43, 40, 3])
  })

  it('offers only everybody with one ticket per person', () => {
    const groups = participantGroups('per_person', [{ tickets: 1, people: 159 }])
    expect(groups).toEqual([{ label: 'Todas las personas', people: 159 }])
  })
})

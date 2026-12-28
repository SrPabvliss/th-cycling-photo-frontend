import { describe, expect, it } from 'vitest'

import type { IApiRafflePreview } from '../types/responses/raffle-preview.response'
import { toRafflePreview } from './raffle-preview.mapper'

const API: IApiRafflePreview = {
  modes: {
    per_person: { tickets: 159, people: 159 },
    per_order: { tickets: 207, people: 159 },
    per_photo: { tickets: 983, people: 159 },
  },
  events: [
    {
      id: 'e1',
      name: 'Downhill Teleférico',
      startDate: '2026-08-29',
      endDate: '2026-08-30',
      place: 'Quito, Pichincha',
      orders: 52,
    },
    {
      id: 'e2',
      name: 'Enduro Coto Bikepark',
      startDate: '2026-11-15',
      endDate: '2026-11-15',
      place: null,
      orders: 21,
    },
  ],
}

describe('toRafflePreview', () => {
  it('keeps the three mode counts and the events, nulls included', () => {
    const preview = toRafflePreview(API)
    expect(preview.modes).toEqual(API.modes)
    expect(preview.events).toEqual(API.events)
    expect(preview.events[1]?.place).toBeNull()
  })
})

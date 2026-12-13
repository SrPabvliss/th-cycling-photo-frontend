import { describe, expect, it } from 'vitest'

import { isEventOnSale, isEventPublished } from './event-visibility.utils'

describe('event visibility', () => {
  const publishedAt = new Date('2026-04-10T08:00:00.000Z')

  it('treats an event with publishedAt as published and a draft as not', () => {
    expect(isEventPublished({ publishedAt })).toBe(true)
    expect(isEventPublished({ publishedAt: null })).toBe(false)
  })

  it('is on sale only when published and not archived', () => {
    expect(isEventOnSale({ publishedAt, status: 'active' })).toBe(true)
    expect(isEventOnSale({ publishedAt, status: 'archived' })).toBe(false)
    expect(isEventOnSale({ publishedAt: null, status: 'active' })).toBe(false)
  })
})

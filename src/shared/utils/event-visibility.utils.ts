import type { EventStatus } from '@/shared/types/event.types'

export function isEventPublished(event: { publishedAt: Date | null }): boolean {
  return event.publishedAt !== null
}

/** Published and not archived: buyers can see and buy from the event. */
export function isEventOnSale(event: { publishedAt: Date | null; status: EventStatus }): boolean {
  return isEventPublished(event) && event.status !== 'archived'
}

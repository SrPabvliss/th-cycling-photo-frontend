import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { IEventListItem } from '../../../types/responses/event-list.response'
import EventCard from './EventCard.vue'

function buildEvent(overrides: Partial<IEventListItem> = {}): IEventListItem {
  return {
    id: 'event-1',
    slug: 'carrera-1',
    name: 'Carrera 1',
    startDate: new Date(2026, 11, 20),
    endDate: new Date(2026, 11, 20),
    provinceName: null,
    cantonName: null,
    coverImageUrl: null,
    coverImageSlug: 'cover-1',
    status: 'active',
    isFrozen: false,
    photoCount: 40,
    totalFileSize: 0,
    organizerId: 'org-1',
    organizerName: 'Club Andes',
    photoQuota: null,
    photosUploaded: 40,
    reviewedCount: 40,
    categorizedCount: 40,
    revenue: '0',
    paidCount: 0,
    deliveredCount: 0,
    giftedCount: 0,
    unpaidCount: 0,
    cancelledCount: 0,
    lastUploadAt: null,
    publishedAt: null,
    isArchived: false,
    alert: null,
    ...overrides,
  } as IEventListItem
}

function mountCard(overrides: Partial<IEventListItem> = {}, canPublish = true) {
  return mount(EventCard, {
    props: { event: buildEvent(overrides), role: 'organizer', canPublish },
  })
}

describe('EventCard', () => {
  it('shows the draft chip and the Publicar button for a draft with cover and photos', async () => {
    const wrapper = mountCard()

    expect(wrapper.text()).toContain('Borrador')
    const publish = wrapper.get('[data-test="event-card-publish"]')
    expect(publish.text()).toBe('Publicar')

    await publish.trigger('click')
    expect(wrapper.emitted('publish')).toEqual([[buildEvent()]])
    expect(wrapper.emitted('view')).toBeUndefined()
  })

  it('shows neither the chip nor the button for a published event', () => {
    const wrapper = mountCard({ publishedAt: new Date(2026, 11, 1) })

    expect(wrapper.text()).not.toContain('Borrador')
    expect(wrapper.find('[data-test="event-card-publish"]').exists()).toBe(false)
  })

  it('offers no Publicar without the permission to update events', () => {
    const wrapper = mountCard({}, false)

    expect(wrapper.find('[data-test="event-card-publish"]').exists()).toBe(false)
  })

  it('keeps the red border of a draft that is out of quota', () => {
    const wrapper = mountCard({ photoQuota: 100, photosUploaded: 100, alert: 'draft' } as never)

    expect(wrapper.classes()).toContain('ev-card--blocked')
  })

  it('offers no Publicar for a draft without photos', () => {
    const wrapper = mountCard({ photoCount: 0 })

    expect(wrapper.text()).toContain('Borrador')
    expect(wrapper.find('[data-test="event-card-publish"]').exists()).toBe(false)
  })

  it('tells a draft without cover to upload one to publish', () => {
    const wrapper = mountCard({ coverImageSlug: null })

    expect(wrapper.text()).toContain('súbela para poder publicar')
    expect(wrapper.find('[data-test="event-card-publish"]').exists()).toBe(false)
  })

  it('offers Copiar enlace only when published', () => {
    expect(mountCard().find('[data-test="event-card-copy"]').exists()).toBe(false)
    expect(
      mountCard({ publishedAt: new Date(2026, 11, 1) })
        .find('[data-test="event-card-copy"]')
        .exists(),
    ).toBe(true)
  })

  it('shows neither the chip nor Copiar enlace for an archived event', () => {
    const wrapper = mountCard({ isArchived: true, status: 'archived' })

    expect(wrapper.text()).toContain('Archivado')
    expect(wrapper.text()).not.toContain('Borrador')
    expect(wrapper.find('[data-test="event-card-copy"]').exists()).toBe(false)
  })
})

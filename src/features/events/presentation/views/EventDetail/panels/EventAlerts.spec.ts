import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { IEventDetail } from '../../../../types/responses/event-detail.response'
import EventAlerts from './EventAlerts.vue'

function buildEvent(overrides: Partial<IEventDetail> = {}): IEventDetail {
  return {
    status: 'active',
    isFrozen: false,
    frozenAt: null,
    publishedAt: null,
    coverImageSlug: 'cover-1',
    photoQuota: null,
    photosUploaded: 0,
    photoCount: 0,
    ...overrides,
  } as IEventDetail
}

function mountAlerts(event: IEventDetail, canPublish = true) {
  return mount(EventAlerts, { props: { event, canPublish } })
}

describe('EventAlerts draft alert', () => {
  it('offers to publish a draft that has a cover', async () => {
    const wrapper = mountAlerts(buildEvent())

    expect(wrapper.get('[data-test="alert-draft"]').text()).toContain(
      'Este evento está en borrador.',
    )
    expect(wrapper.find('[data-test="alert-upload-cover"]').exists()).toBe(false)

    await wrapper.get('[data-test="alert-publish"]').trigger('click')

    expect(wrapper.emitted('publish')).toHaveLength(1)
  })

  it('asks for a cover and disables publishing when the draft has none', async () => {
    const wrapper = mountAlerts(buildEvent({ coverImageSlug: null }))

    expect(wrapper.get('[data-test="alert-draft"]').text()).toContain(
      'Para publicarlo falta la portada.',
    )
    expect(wrapper.get('[data-test="alert-publish"]').attributes('disabled')).toBeDefined()

    await wrapper.get('[data-test="alert-upload-cover"]').trigger('click')

    expect(wrapper.emitted('upload-cover')).toHaveLength(1)
  })

  it('shows no buttons without permission to publish', () => {
    const wrapper = mountAlerts(buildEvent(), false)

    expect(wrapper.find('[data-test="alert-draft"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="alert-publish"]').exists()).toBe(false)
  })

  it('still offers publishing a frozen draft that has a cover', () => {
    const wrapper = mountAlerts(buildEvent({ isFrozen: true }))

    const publish = wrapper.get('[data-test="alert-publish"]')

    expect(publish.attributes('disabled')).toBeUndefined()
  })

  it('does not offer a cover upload for a frozen draft without cover', () => {
    const wrapper = mountAlerts(buildEvent({ isFrozen: true, coverImageSlug: null }))

    expect(wrapper.find('[data-test="alert-upload-cover"]').exists()).toBe(false)
    expect(wrapper.get('[data-test="alert-publish"]').attributes('disabled')).toBeDefined()
  })

  it('shows no draft alert for an archived draft', () => {
    const wrapper = mountAlerts(buildEvent({ status: 'archived' }), false)

    expect(wrapper.find('[data-test="alert-draft"]').exists()).toBe(false)
  })

  it('shows nothing for a published event', () => {
    const wrapper = mountAlerts(buildEvent({ publishedAt: new Date('2026-12-01') }))

    expect(wrapper.find('[data-test="alert-draft"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="alerts"]').exists()).toBe(false)
  })
})

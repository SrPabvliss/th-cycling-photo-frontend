import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, ref } from 'vue'

import PublishEventModal from './PublishEventModal.vue'

const publishEvent = vi.fn()

vi.mock('../../../composables/mutations/use-publish-event', () => ({
  usePublishEvent: () => ({ mutateAsync: publishEvent, isPending: ref(false) }),
}))

// NModal teleports its content; render the slots inline so the modal body is reachable.
const NModalStub = defineComponent({
  template: '<div><slot /><slot name="footer" /></div>',
})

function mountModal(photoCount = 1200) {
  return mount(PublishEventModal, {
    props: { show: true, event: { id: 'event-1', photoCount } },
    global: { stubs: { Modal: NModalStub } },
  })
}

describe('PublishEventModal', () => {
  beforeEach(() => {
    publishEvent.mockReset()
    publishEvent.mockResolvedValue({})
  })

  it('names how many photos go on sale', () => {
    expect(mountModal().text()).toContain('Las 1.200 fotos subidas salen a la venta')
  })

  it('says there are no photos yet when the event is empty', () => {
    const text = mountModal(0).text()
    expect(text).toContain(
      'Todavía no tiene fotos. Las que subas saldrán a la venta con los precios y métodos de cobro del evento.',
    )
    expect(text).not.toContain('Las 0 fotos')
  })

  it('uses the singular for one photo', () => {
    expect(mountModal(1).text()).toContain(
      'La foto subida sale a la venta con los precios y métodos de cobro del evento.',
    )
  })

  it('publishes the event on confirm, then reports done and closes', async () => {
    const wrapper = mountModal()

    await wrapper.get('[data-test="publish-confirm"]').trigger('click')
    await vi.waitFor(() => expect(wrapper.emitted('done')).toHaveLength(1))

    expect(publishEvent).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('update:show')).toEqual([[false]])
  })

  it('does not report done when publishing fails', async () => {
    publishEvent.mockRejectedValue(new Error('boom'))
    const wrapper = mountModal()

    await wrapper
      .get('[data-test="publish-confirm"]')
      .trigger('click')
      .catch(() => {})
    await new Promise((resolve) => setTimeout(resolve))

    expect(wrapper.emitted('done')).toBeUndefined()
  })

  it('closes without reporting done when the event was already published elsewhere', async () => {
    publishEvent.mockRejectedValue({
      isAxiosError: true,
      response: { data: { error: { messageKey: 'event.already_published' } } },
    })
    const wrapper = mountModal()

    await wrapper.get('[data-test="publish-confirm"]').trigger('click')
    await new Promise((resolve) => setTimeout(resolve))

    expect(wrapper.emitted('done')).toBeUndefined()
    expect(wrapper.emitted('update:show')).toEqual([[false]])
  })
})

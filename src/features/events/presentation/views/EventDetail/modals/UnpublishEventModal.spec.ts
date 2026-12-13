import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, ref } from 'vue'

import UnpublishEventModal from './UnpublishEventModal.vue'

const unpublishEvent = vi.fn()

vi.mock('../../../../composables/mutations/use-unpublish-event', () => ({
  useUnpublishEvent: () => ({ mutateAsync: unpublishEvent, isPending: ref(false) }),
}))

// NModal teleports its content; render the slots inline so the modal body is reachable.
const NModalStub = defineComponent({
  template: '<div><slot /><slot name="footer" /></div>',
})

function mountModal() {
  return mount(UnpublishEventModal, {
    props: { show: true, event: { id: 'event-1' } },
    global: { stubs: { Modal: NModalStub } },
  })
}

describe('UnpublishEventModal', () => {
  beforeEach(() => {
    unpublishEvent.mockReset()
    unpublishEvent.mockResolvedValue({})
  })

  it('explains what happens to orders and carts', () => {
    const text = mountModal().text()

    expect(text).toContain('Los pedidos ya hechos siguen su curso.')
    expect(text).toContain('Los carritos se revisan cuando el cliente vuelve.')
  })

  it('unpublishes the event on confirm, then reports done and closes', async () => {
    const wrapper = mountModal()

    await wrapper.get('[data-test="unpublish-confirm"]').trigger('click')
    await vi.waitFor(() => expect(wrapper.emitted('done')).toHaveLength(1))

    expect(unpublishEvent).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('update:show')).toEqual([[false]])
  })

  it('keeps the modal open when unpublishing fails', async () => {
    unpublishEvent.mockRejectedValue(new Error('boom'))
    const wrapper = mountModal()

    await wrapper.get('[data-test="unpublish-confirm"]').trigger('click')
    await new Promise((resolve) => setTimeout(resolve))

    expect(wrapper.emitted('done')).toBeUndefined()
    expect(wrapper.emitted('update:show')).toBeUndefined()
  })

  it('closes without reporting done when the event was already a draft', async () => {
    unpublishEvent.mockRejectedValue({
      isAxiosError: true,
      response: { data: { error: { messageKey: 'event.not_published' } } },
    })
    const wrapper = mountModal()

    await wrapper.get('[data-test="unpublish-confirm"]').trigger('click')
    await new Promise((resolve) => setTimeout(resolve))

    expect(wrapper.emitted('done')).toBeUndefined()
    expect(wrapper.emitted('update:show')).toEqual([[false]])
  })
})

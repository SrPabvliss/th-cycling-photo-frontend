import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, ref } from 'vue'

import CoverUploadModal from './CoverUploadModal.vue'

vi.mock('@/features/event-assets/composables/mutations/use-upload-asset', () => ({
  useUploadAsset: () => ({ mutateAsync: vi.fn(), isPending: ref(false) }),
}))

// NModal teleports its content; render the slots inline so the modal body is reachable.
const NModalStub = defineComponent({
  template: '<div><slot /><slot name="footer" /></div>',
})

function mountModal(event: { coverImageSlug: string | null; publishedAt: Date | null }) {
  return mount(CoverUploadModal, {
    props: { show: true, event: { id: 'event-1', name: 'Rally', ...event } as never },
    global: { stubs: { Modal: NModalStub } },
  })
}

describe('CoverUploadModal', () => {
  it('offers to upload the cover of a draft without saying it publishes', () => {
    const wrapper = mountModal({ coverImageSlug: null, publishedAt: null })

    expect(wrapper.get('[data-test="cover-upload-confirm"]').text()).toBe('Subir portada')
    const notice = wrapper.get('[data-test="cover-upload-notice"]').text()
    expect(notice).toContain('Con esta imagen el evento queda listo para publicarse.')
    expect(notice).toContain('Sigue en borrador hasta que lo publiques.')
    expect(wrapper.text()).not.toContain('Subir y publicar')
  })

  it('keeps the "never hidden" footnote when a published event replaces its cover', () => {
    const wrapper = mountModal({ coverImageSlug: 'cover', publishedAt: new Date() })

    expect(wrapper.get('[data-test="cover-upload-confirm"]').text()).toBe('Reemplazar')
    expect(wrapper.get('[data-test="cover-upload-footnote"]').text()).toContain(
      'El evento no deja de ser visible en ningún momento.',
    )
  })

  it('does not claim visibility when a draft replaces its cover', () => {
    const wrapper = mountModal({ coverImageSlug: 'cover', publishedAt: null })

    const footnote = wrapper.get('[data-test="cover-upload-footnote"]').text()
    expect(footnote).not.toContain('no deja de ser visible')
    expect(footnote).toContain('El evento sigue en borrador.')
  })
})

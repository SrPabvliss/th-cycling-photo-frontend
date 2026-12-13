import { beforeEach, describe, expect, it } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

import { toCurrentUser } from '@/core/auth/current-user.mapper'
import { useSessionStore } from '@/core/auth/stores/session.store'
import RecapBanner from './RecapBanner.vue'

function mountBanner(signedIn: boolean) {
  const pinia = createPinia()
  setActivePinia(pinia)
  if (signedIn) {
    useSessionStore().setSession(
      'token',
      toCurrentUser({
        id: 'user-1',
        email: 'rider@example.com',
        firstName: null,
        lastName: null,
        role: 'customer',
      }),
    )
  }
  return mount(RecapBanner, {
    global: { plugins: [pinia], stubs: { RouterLink: RouterLinkStub } },
  })
}

describe('RecapBanner', () => {
  beforeEach(() => localStorage.clear())

  it('takes a signed-in person straight into their recap', () => {
    const wrapper = mountBanner(true)
    const link = wrapper.findComponent(RouterLinkStub)

    expect(wrapper.find('h2').text()).toBe('Tu 2026 ya está listo')
    expect(link.text()).toBe('Ver mi recap')
    expect(link.props('to')).toBe('/recap/2026')
  })

  it('asks a visitor to sign in, and brings them back to their recaps', () => {
    const wrapper = mountBanner(false)
    const link = wrapper.findComponent(RouterLinkStub)

    expect(wrapper.text()).toContain('Ingresa con tu cuenta para ver tu recap.')
    expect(link.text()).toBe('Ingresar')
    expect(link.props('to')).toEqual({
      path: '/login',
      query: { redirect: '/account/orders?tab=recaps' },
    })
  })

  it('keeps the drawing away from screen readers', () => {
    const picture = mountBanner(true).find('.recap-art__picture')

    expect(picture.attributes('aria-hidden')).toBe('true')
    expect(picture.find('svg').exists()).toBe(true)
  })
})

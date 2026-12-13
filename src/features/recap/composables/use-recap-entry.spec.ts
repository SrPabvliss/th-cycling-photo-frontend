import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h } from 'vue'

import { toCurrentUser } from '@/core/auth/current-user.mapper'
import { useSessionStore } from '@/core/auth/stores/session.store'
import { httpClient } from '@/core/http/axios-client'
import { useRecapEntry } from './use-recap-entry'

vi.mock('@/core/http/axios-client', () => ({ httpClient: { get: vi.fn() } }))

const AVAILABILITY = '/recaps/2026/me/availability'

function mountProbe(options: { forVisitors?: boolean } = {}) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const session = useSessionStore()
  const Probe = defineComponent({
    setup() {
      const isShown = useRecapEntry('recap-2026', options)
      return () => h('span', isShown.value ? 'shown' : 'hidden')
    },
  })
  const wrapper = mount(Probe, { global: { plugins: [pinia, [VueQueryPlugin, { queryClient }]] } })
  return { wrapper, session }
}

const signIn = (session: ReturnType<typeof useSessionStore>, isOn: boolean) =>
  session.setSession(
    'token',
    toCurrentUser({
      id: 'user-1',
      email: 'rider@example.com',
      firstName: null,
      lastName: null,
      role: 'customer',
      featureFlags: { 'recap-2026': isOn },
    }),
  )

/** What the server answers to each address this composable may ask. */
function serverSays(answers: { flags?: Record<string, boolean>; available?: boolean | Error }) {
  vi.mocked(httpClient.get).mockImplementation(async (url: string) => {
    if (url === AVAILABILITY) {
      if (answers.available instanceof Error) throw answers.available
      return { data: { available: answers.available } } as never
    }
    return { data: answers.flags ?? {} } as never
  })
}

const askedAvailability = () =>
  vi.mocked(httpClient.get).mock.calls.some(([url]) => url === AVAILABILITY)

describe('useRecapEntry', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.mocked(httpClient.get).mockReset()
  })

  it('shows the entry to a signed-in person with the flag on and a recap of their own', async () => {
    serverSays({ available: true })
    const { wrapper, session } = mountProbe()
    signIn(session, true)

    expect(wrapper.text()).toBe('hidden')
    await flushPromises()

    expect(httpClient.get).toHaveBeenCalledWith(AVAILABILITY, { silent: true })
    expect(wrapper.text()).toBe('shown')
  })

  it('hides it from a signed-in person who has no recap', async () => {
    serverSays({ available: false })
    const { wrapper, session } = mountProbe()
    signIn(session, true)
    await flushPromises()

    expect(wrapper.text()).toBe('hidden')
  })

  it('hides it, and does not even ask, while the flag is off', async () => {
    serverSays({ available: true })
    const { wrapper, session } = mountProbe()
    signIn(session, false)
    await flushPromises()

    expect(askedAvailability()).toBe(false)
    expect(wrapper.text()).toBe('hidden')
  })

  it('hides it when the answer cannot be read', async () => {
    serverSays({ available: new Error('offline') })
    const { wrapper, session } = mountProbe()
    signIn(session, true)
    await flushPromises()

    expect(wrapper.text()).toBe('hidden')
  })

  it('asks again for the next person who signs in on the same tab, and never reuses the answer of the one before', async () => {
    serverSays({ available: true })
    const { wrapper, session } = mountProbe()
    signIn(session, true)
    await flushPromises()
    expect(wrapper.text()).toBe('shown')

    // The session ends without a full sign-out (an expired one keeps the cache) and another person signs in.
    serverSays({ available: false })
    session.setSession(
      'token-2',
      toCurrentUser({
        id: 'user-2',
        email: 'other@example.com',
        firstName: null,
        lastName: null,
        role: 'customer',
        featureFlags: { 'recap-2026': true },
      }),
    )
    await flushPromises()

    expect(wrapper.text()).toBe('hidden')
  })

  it('shows a visitor only the entries open to visitors, without asking for a recap', async () => {
    serverSays({ flags: { 'recap-2026': true } })
    const forVisitors = mountProbe({ forVisitors: true })
    await flushPromises()
    expect(forVisitors.wrapper.text()).toBe('shown')

    const forMembers = mountProbe()
    await flushPromises()
    expect(forMembers.wrapper.text()).toBe('hidden')
    expect(askedAvailability()).toBe(false)
  })
})

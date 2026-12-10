import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h } from 'vue'

import { toCurrentUser } from '@/core/auth/current-user.mapper'
import { useSessionStore } from '@/core/auth/stores/session.store'
import { httpClient } from '@/core/http/axios-client'
import { useFeatureFlag } from './use-feature-flag'

vi.mock('@/core/http/axios-client', () => ({ httpClient: { get: vi.fn() } }))

const Probe = defineComponent({
  setup() {
    const isOn = useFeatureFlag('landing-ad-before-pricing')
    return () => h('span', isOn.value ? 'on' : 'off')
  },
})

function mountProbe() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const session = useSessionStore()
  const wrapper = mount(Probe, { global: { plugins: [pinia, [VueQueryPlugin, { queryClient }]] } })
  return { wrapper, session }
}

const answer = (data: Record<string, boolean>) =>
  ({ data }) as Awaited<ReturnType<typeof httpClient.get>>

const user = (featureFlags?: Record<string, boolean>) =>
  toCurrentUser({
    id: 'user-1',
    email: 'rider@example.com',
    firstName: null,
    lastName: null,
    role: 'customer',
    featureFlags,
  })

describe('useFeatureFlag', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.mocked(httpClient.get).mockReset()
  })

  it('asks for the visitor flags without a session, and is off until they arrive', async () => {
    vi.mocked(httpClient.get).mockResolvedValue(answer({ 'landing-ad-before-pricing': true }))
    const { wrapper } = mountProbe()

    expect(wrapper.text()).toBe('off')
    await flushPromises()

    expect(httpClient.get).toHaveBeenCalledWith('/feature-flags', { silent: true })
    expect(wrapper.text()).toBe('on')
  })

  it('stays off for a visitor when the flags cannot be read', async () => {
    vi.mocked(httpClient.get).mockRejectedValue(new Error('offline'))
    const { wrapper } = mountProbe()
    await flushPromises()

    expect(wrapper.text()).toBe('off')
  })

  it('reads the flags of a signed-in person from their session, without another request', async () => {
    const { wrapper, session } = mountProbe()
    vi.mocked(httpClient.get).mockClear()

    session.setSession('token', user({ 'landing-ad-before-pricing': true }))
    await flushPromises()

    expect(wrapper.text()).toBe('on')
    expect(httpClient.get).not.toHaveBeenCalled()
  })

  it('is off for a signed-in person whose session carries no flags', async () => {
    vi.mocked(httpClient.get).mockResolvedValue(answer({ 'landing-ad-before-pricing': true }))
    const { wrapper, session } = mountProbe()
    await flushPromises()

    session.setSession('token', user())
    await flushPromises()

    expect(wrapper.text()).toBe('off')
  })
})

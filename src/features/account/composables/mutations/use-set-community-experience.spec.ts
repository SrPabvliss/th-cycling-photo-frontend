import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent } from 'vue'

const post = vi.fn()
const get = vi.fn()

vi.mock('@/core/http/axios-client', () => ({
  httpClient: {
    post: (...args: unknown[]) => post(...args),
    get: (...args: unknown[]) => get(...args),
  },
}))

import { toCurrentUser } from '@/core/auth/current-user.mapper'
import { useSessionStore } from '@/core/auth/stores/session.store'
import { useSetCommunityExperience } from './use-set-community-experience'

function host<T>(use: () => T): T {
  let result!: T
  const Host = defineComponent({
    setup() {
      result = use()
      return () => null
    },
  })
  mount(Host, { global: { plugins: [[VueQueryPlugin, { queryClient: new QueryClient() }]] } })
  return result
}

const ME = { id: 'u1', email: 'ana@correo.com', firstName: 'Ana', lastName: null, role: 'customer' }

function signIn(communityExperience: boolean) {
  useSessionStore().setSession('token', toCurrentUser({ ...ME, communityExperience } as never))
}

describe('useSetCommunityExperience', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    post.mockReset().mockResolvedValue({ data: null })
    get.mockReset()
  })

  it('records the consent on accepting, and reads the session again', async () => {
    signIn(false)
    get.mockResolvedValue({ data: { ...ME, communityExperience: true } })
    const mutation = host(() => useSetCommunityExperience())

    await mutation.mutateAsync(true)

    expect(post).toHaveBeenCalledWith(
      '/auth/consents',
      { types: ['community_experience'] },
      { silent: undefined },
    )
    expect(get).toHaveBeenCalledWith('/auth/me', { silent: true })
    expect(useSessionStore().currentUser?.communityExperience).toBe(true)
  })

  it('revokes the consent on withdrawing it', async () => {
    signIn(true)
    get.mockResolvedValue({ data: { ...ME, communityExperience: false } })
    const mutation = host(() => useSetCommunityExperience({ silent: true }))

    await mutation.mutateAsync(false)

    expect(post).toHaveBeenCalledWith(
      '/auth/consents/revoke',
      { types: ['community_experience'] },
      { silent: true },
    )
    expect(useSessionStore().currentUser?.communityExperience).toBe(false)
  })

  it('does not touch the community emails consent', async () => {
    useSessionStore().setSession(
      'token',
      toCurrentUser({ ...ME, communityEmails: true, communityExperience: false } as never),
    )
    get.mockResolvedValue({ data: { ...ME, communityEmails: true, communityExperience: true } })
    const mutation = host(() => useSetCommunityExperience())

    await mutation.mutateAsync(true)

    expect(post).toHaveBeenCalledTimes(1)
    expect(useSessionStore().currentUser?.communityEmails).toBe(true)
  })
})

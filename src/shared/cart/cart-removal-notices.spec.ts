import { beforeEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent } from 'vue'

import { API_ROUTES } from '@/core/api/api-routes'
import { CART_QUERY_KEYS } from '@/shared/constants/cart-query-keys'
import { useCartStore } from '@/shared/stores/cart.store'
import { useCartRemovalNotices, type ICartRemovalNotices } from './cart-removal-notices'

const { http } = vi.hoisted(() => ({ http: { get: vi.fn(), post: vi.fn() } }))
vi.mock('@/core/http/axios-client', () => ({
  httpClient: {
    get: (...args: unknown[]) => http.get(...args),
    post: (...args: unknown[]) => http.post(...args),
  },
}))

const NOTICE = { eventId: 'e1', eventName: 'Mama Rumi', photoCount: 2 }

function setup() {
  setActivePinia(createPinia())
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  let api!: ICartRemovalNotices
  mount(
    defineComponent({
      setup() {
        api = useCartRemovalNotices()
        return () => null
      },
    }),
    { global: { plugins: [[VueQueryPlugin, { queryClient }]] } },
  )
  return { api: () => api, queryClient, sessionId: useCartStore().sessionId }
}

describe('useCartRemovalNotices', () => {
  beforeEach(() => {
    http.get.mockReset()
    http.post.mockReset()
    http.post.mockResolvedValue({ data: null })
  })

  it('reads the notices of the session, silently', async () => {
    http.get.mockResolvedValue({ data: [NOTICE] })
    const { api, sessionId } = setup()
    await flushPromises()

    expect(http.get).toHaveBeenCalledWith(API_ROUTES.CART.REMOVAL_NOTICES, {
      params: { sessionId },
      silent: true,
    })
    expect(api().notices.value).toEqual([NOTICE])
    expect(api().isSettled.value).toBe(true)
  })

  it('is not settled until the first answer', async () => {
    http.get.mockReturnValue(new Promise(() => {}))
    const { api } = setup()
    await flushPromises()

    expect(api().isSettled.value).toBe(false)
  })

  it('counts a failed read as no notices, and as settled after a single request', async () => {
    http.get.mockRejectedValue(new Error('network'))
    const { api } = setup()
    await flushPromises()

    expect(http.get).toHaveBeenCalledTimes(1)
    expect(api().notices.value).toEqual([])
    expect(api().isSettled.value).toBe(true)
  })

  it('keeps the notices it had when a later read fails', async () => {
    http.get.mockResolvedValue({ data: [NOTICE] })
    const { api, queryClient } = setup()
    await flushPromises()

    http.get.mockRejectedValue(new Error('network'))
    await queryClient.refetchQueries({ queryKey: CART_QUERY_KEYS.removalNotices() })
    await flushPromises()

    expect(api().notices.value).toEqual([NOTICE])
  })

  it('takes the notice out at once and tells the server with the session', async () => {
    http.get.mockResolvedValue({ data: [NOTICE, { ...NOTICE, eventId: 'e2' }] })
    const { api, sessionId } = setup()
    await flushPromises()

    const done = api().dismiss('e1')
    expect(api().notices.value.map((notice) => notice.eventId)).toEqual(['e2'])
    await done

    expect(http.post).toHaveBeenCalledWith(
      API_ROUTES.CART.REMOVAL_NOTICES_SEEN,
      { eventId: 'e1', sessionId },
      { silent: true },
    )
  })

  it('does not throw when the server cannot be told', async () => {
    http.get.mockResolvedValue({ data: [NOTICE] })
    http.post.mockRejectedValue(new Error('network'))
    const { api } = setup()
    await flushPromises()

    await expect(api().dismiss('e1')).resolves.toBeUndefined()
    expect(api().notices.value).toEqual([])
  })
})

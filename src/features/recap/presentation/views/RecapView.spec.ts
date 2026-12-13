import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import type { IMyRecap } from '../../types/responses/my-recap.response'

const query = reactive({
  data: undefined as IMyRecap | undefined,
  error: null as unknown,
  status: 'pending' as 'pending' | 'error' | 'success',
  isFetching: false,
})
const refetch = vi.fn()
vi.mock('../../composables/queries/use-my-recap', async () => {
  const { toRef } = await import('vue')
  return {
    useMyRecapQuery: () => ({
      data: toRef(query, 'data'),
      error: toRef(query, 'error'),
      status: toRef(query, 'status'),
      isFetching: toRef(query, 'isFetching'),
      refetch,
    }),
  }
})

import RecapView from './RecapView.vue'

const recap = (version = ''): IMyRecap => ({
  year: 2026,
  kind: 'con',
  name: 'Ana',
  video: {
    play: `https://files.test/recap-bajada.mp4${version}`,
    share: `https://files.test/recap.mp4${version}`,
  },
  cards: [
    { url: `https://files.test/revista.jpg${version}`, alt: 'Portada de revista', kind: 'revista' },
  ],
  fan: [`https://files.test/revista.jpg${version}`],
  expiresAt: '2027-01-01T06:00:00.000Z',
})

const mounted = ref<{ unmount(): void }[]>([])
async function mountView() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/recap/2026', component: RecapView },
      { path: '/:any(.*)*', component: { render: () => null } },
    ],
  })
  await router.push('/recap/2026')
  const wrapper = mount(
    { template: '<RouterView />' },
    { attachTo: document.body, global: { plugins: [router] } },
  )
  mounted.value.push(wrapper)
  await flushPromises()
  const frame = wrapper.get('iframe').element as HTMLIFrameElement
  const post = vi.fn()
  // jsdom gives the iframe a window of its own; what matters here is what is sent to it.
  Object.defineProperty(frame.contentWindow, 'postMessage', { value: post, configurable: true })
  const say = async (
    type: string,
    origin = window.location.origin,
    source: unknown = frame.contentWindow,
  ) => {
    window.dispatchEvent(
      new MessageEvent('message', { data: { type }, origin, source: source as Window }),
    )
    await flushPromises()
  }
  return { wrapper, router, post, say }
}

describe('RecapView', () => {
  beforeEach(() => {
    Object.assign(query, { data: undefined, error: null, status: 'pending', isFetching: false })
    refetch.mockReset()
  })
  afterEach(() => {
    while (mounted.value.length) mounted.value.pop()!.unmount()
  })

  it('frames the shared player, which holds nobody data in its address', async () => {
    const { wrapper } = await mountView()

    expect(wrapper.get('iframe').attributes('src')).toBe('/recap-player/2026/index.html')
    expect(wrapper.get('[role="dialog"]').attributes('data-state')).toBe('loading')
  })

  it('sends the recap to the player when the player says it is ready', async () => {
    Object.assign(query, { data: recap(), status: 'success' })
    const { post, say } = await mountView()
    expect(post).not.toHaveBeenCalled()

    await say('recap-player:ready')

    expect(post).toHaveBeenCalledTimes(1)
    expect(post).toHaveBeenCalledWith(
      { type: 'recap-player:data', recap: recap() },
      window.location.origin,
    )
  })

  it('sends it as soon as it arrives when the player was ready first', async () => {
    const { post, say } = await mountView()
    await say('recap-player:ready')
    expect(post).not.toHaveBeenCalled()

    Object.assign(query, { data: recap(), status: 'success' })
    await flushPromises()

    expect(post).toHaveBeenCalledWith(
      { type: 'recap-player:data', recap: recap() },
      window.location.origin,
    )
  })

  it('ignores a ready message from another origin or from another window', async () => {
    Object.assign(query, { data: recap(), status: 'success' })
    const { post, say } = await mountView()

    await say('recap-player:ready', 'https://evil.example')
    await say('recap-player:ready', window.location.origin, window)

    expect(post).not.toHaveBeenCalled()
  })

  it('asks for new links when the player reports expired ones, and sends them', async () => {
    Object.assign(query, { data: recap(), status: 'success' })
    const { post, say } = await mountView()
    await say('recap-player:ready')

    await say('recap-player:expired')
    expect(refetch).toHaveBeenCalledTimes(1)

    query.data = recap('?v=2')
    await flushPromises()
    expect(post).toHaveBeenLastCalledWith(
      { type: 'recap-player:data', recap: recap('?v=2') },
      window.location.origin,
    )
  })

  it('tells a person without a recap apart from a recap that could not be read', async () => {
    Object.assign(query, { status: 'error', error: { response: { status: 404 } } })
    const missing = await mountView()
    expect(missing.wrapper.get('[role="dialog"]').attributes('data-state')).toBe('missing')
    missing.wrapper.unmount()
    mounted.value.pop()

    Object.assign(query, { status: 'error', error: { response: { status: 502 } } })
    const failed = await mountView()
    expect(failed.wrapper.get('[role="dialog"]').attributes('data-state')).toBe('failed')
  })

  it('shows the app splash while the recap is on its way, and nothing over the player once it is there', async () => {
    const { wrapper } = await mountView()
    expect(wrapper.get('[role="status"]').text()).toContain('Cargando tu recap')

    Object.assign(query, { data: recap(), status: 'success' })
    await flushPromises()
    expect(wrapper.find('.recap-state').exists()).toBe(false)
  })

  it('tells a person without a recap so, with the empty passport and the way to their photos', async () => {
    Object.assign(query, { status: 'error', error: { response: { status: 404 } } })
    const { wrapper, router } = await mountView()

    expect(wrapper.get('h1').text()).toBe('No tienes un recap del 2026')
    expect(wrapper.find('[data-illustration="pasaporteVacio"]').exists()).toBe(true)
    const button = wrapper.findAll('button').find((b) => b.text() === 'Ir a Mis fotos')!
    await button.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/account/orders?tab=recaps')
  })

  it('offers to try again when the recap could not be read', async () => {
    Object.assign(query, { status: 'error', error: new Error('boom') })
    const { wrapper } = await mountView()

    expect(wrapper.get('[role="alert"]').text()).toContain('tu recap')
    const retry = wrapper.findAll('button').find((b) => b.text() === 'Reintentar')!
    await retry.trigger('click')
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('goes back, without a second copy in the history, when it was opened from Mis recaps', async () => {
    const { wrapper, router } = await mountView()
    // The router of these tests keeps its history in memory; in the browser it is the history entry
    // that says which screen the recap was opened from.
    window.history.replaceState({ back: '/account/orders?tab=recaps' }, '')
    const back = vi.spyOn(router, 'back')

    await wrapper.get('button[aria-label="Cerrar el recap"]').trigger('click')
    window.history.replaceState(null, '')

    expect(back).toHaveBeenCalledOnce()
  })

  it('closes to Mis recaps, also when it was opened from another screen of the app', async () => {
    const { wrapper, router } = await mountView()
    // As when it is opened from the home page: there is a screen to go "back" to, and it is not used.
    await router.push('/')
    await router.push('/recap/2026')
    await flushPromises()

    await wrapper.get('button[aria-label="Cerrar el recap"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe('/account/orders?tab=recaps')
  })
})

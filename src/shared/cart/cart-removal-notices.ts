import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, type ComputedRef } from 'vue'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'
import { CART_QUERY_KEYS } from '@/shared/constants/cart-query-keys'
import { useCartStore } from '@/shared/stores/cart.store'

/** An event that stopped being available took its photos out of the cart; the buyer is told once. */
export interface ICartRemovalNotice {
  eventId: string
  eventName: string
  photoCount: number
}

export interface ICartRemovalNotices {
  notices: ComputedRef<ICartRemovalNotice[]>
  /** The first read has answered, with notices or with an error. */
  isSettled: ComputedRef<boolean>
  /** The buyer saw it: the server forgets it and it leaves the screen at once. */
  dismiss(eventId: string): Promise<void>
}

/**
 * The notices of photos taken out of this visitor's cart. Reading them is also what retires the
 * photos on the server, and they share the cart's key, so every refresh of the cart reads them.
 * A failed read is "no notices": it never gets in the way of the cart itself.
 */
export function useCartRemovalNotices(): ICartRemovalNotices {
  const queryClient = useQueryClient()
  const cartStore = useCartStore()
  const key = CART_QUERY_KEYS.removalNotices()

  const query = useQuery({
    queryKey: key,
    // The checkout waits on this: a failing endpoint must settle at once, not after the backoff.
    retry: false,
    queryFn: async () => {
      const { data } = await httpClient.get<ICartRemovalNotice[]>(API_ROUTES.CART.REMOVAL_NOTICES, {
        params: { sessionId: cartStore.sessionId },
        silent: true,
      })
      return data
    },
  })

  // A failed read shows nothing, but one that fails after an answer keeps what it had.
  const notices = computed(() => query.data.value ?? [])
  const isSettled = computed(() => !query.isPending.value)

  async function dismiss(eventId: string) {
    queryClient.setQueryData<ICartRemovalNotice[]>(key, (current) =>
      (current ?? []).filter((notice) => notice.eventId !== eventId),
    )
    try {
      await httpClient.post(
        API_ROUTES.CART.REMOVAL_NOTICES_SEEN,
        { eventId, sessionId: cartStore.sessionId },
        { silent: true },
      )
    } catch {
      // Not marked as seen: it shows again the next time, which is better than losing it.
    }
  }

  return { notices, isSettled, dismiss }
}

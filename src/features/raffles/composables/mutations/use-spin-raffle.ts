import type { Ref } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import { RAFFLE_QUERY_KEYS } from '../../constants/query-keys'
import { toSpinResult } from '../../mappers/raffle-live.mapper'
import type { ISpinRaffleRequest } from '../../types/requests/spin-raffle.request'
import type { IApiSpinResult, ISpinResult } from '../../types/responses/raffle-live.response'
import { useLiveStageCache } from './live-stage-cache'

/** A spin that has not answered by then counts as failed; the screen then rereads the live state. */
export const SPIN_TIMEOUT_MS = 15_000

/**
 * The server picks the ticket; the screen only animates to it. No `onError` here: after any
 * failure the live director rereads the state, since the round may exist all the same.
 */
export function useSpinRaffle(id: Ref<string>) {
  const queryClient = useQueryClient()
  const cache = useLiveStageCache(id)

  return useMutation({
    mutationFn: async (request: ISpinRaffleRequest): Promise<ISpinResult> => {
      const response = await httpClient.post<IApiSpinResult>(
        API_ROUTES.RAFFLES.ROUNDS(id.value),
        request,
        {
          silent: true,
          timeout: SPIN_TIMEOUT_MS,
        },
      )
      return toSpinResult(response.data)
    },
    onSuccess: (result) => {
      cache.afterSpin(result)
      // The first live spin freezes the list: the detail says so.
      void queryClient.invalidateQueries({
        queryKey: RAFFLE_QUERY_KEYS.detail(id.value),
        exact: true,
      })
    },
  })
}

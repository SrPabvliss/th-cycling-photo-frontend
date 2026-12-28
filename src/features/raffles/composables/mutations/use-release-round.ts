import type { Ref } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import { RAFFLE_QUERY_KEYS } from '../../constants/query-keys'
import { toReleaseResult } from '../../mappers/raffle-live.mapper'
import type {
  IApiReleaseResult,
  IRaffleReleaseResult,
} from '../../types/responses/raffle-live.response'
import { useLiveStageCache } from './live-stage-cache'

/**
 * The holder did not answer: during the stream the prize is spun again (the server points the
 * stage at it); after the stream it passes to the next alternate.
 */
export function useReleaseRound(id: Ref<string>) {
  const queryClient = useQueryClient()
  const cache = useLiveStageCache(id)

  return useMutation({
    mutationFn: async (roundId: string): Promise<IRaffleReleaseResult> => {
      const response = await httpClient.post<IApiReleaseResult>(
        API_ROUTES.RAFFLES.RELEASE_ROUND(id.value, roundId),
        {},
        { silent: true },
      )
      return toReleaseResult(response.data)
    },
    onSuccess: (result) => cache.afterSuccess(result.stage),
    onError: cache.afterError,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: RAFFLE_QUERY_KEYS.winners(id.value) })
      void queryClient.invalidateQueries({
        queryKey: RAFFLE_QUERY_KEYS.detail(id.value),
        exact: true,
      })
      void queryClient.invalidateQueries({ queryKey: RAFFLE_QUERY_KEYS.record(id.value) })
    },
  })
}

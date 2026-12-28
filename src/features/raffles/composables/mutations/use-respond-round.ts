import type { Ref } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import { RAFFLE_QUERY_KEYS } from '../../constants/query-keys'
import { toRaffleRound } from '../../mappers/raffle-live.mapper'
import type { IApiRaffleRound, IRaffleRound } from '../../types/responses/raffle-live.response'

/** «Respondió»: the holder answered, before or after the clock ran out. Also after the close. */
export function useRespondRound(id: Ref<string>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (roundId: string): Promise<IRaffleRound> => {
      const response = await httpClient.post<{ round: IApiRaffleRound }>(
        API_ROUTES.RAFFLES.RESPOND_ROUND(id.value, roundId),
        {},
        { silent: true },
      )
      return toRaffleRound(response.data.round)
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: RAFFLE_QUERY_KEYS.live(id.value) })
      void queryClient.invalidateQueries({ queryKey: RAFFLE_QUERY_KEYS.winners(id.value) })
      void queryClient.invalidateQueries({
        queryKey: RAFFLE_QUERY_KEYS.detail(id.value),
        exact: true,
      })
    },
  })
}

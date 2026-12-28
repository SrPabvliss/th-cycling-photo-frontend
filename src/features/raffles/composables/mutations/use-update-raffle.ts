import type { Ref } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import { RAFFLE_QUERY_KEYS } from '../../constants/query-keys'
import type { ISaveRaffleRequest } from '../../types/requests/save-raffle.request'

/** Full replace of the raffle. Silent: the edit screen says the outcome inline. */
export function useUpdateRaffle(id: Ref<string>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: ISaveRaffleRequest): Promise<{ id: string }> => {
      const response = await httpClient.patch<{ id: string }>(
        API_ROUTES.RAFFLES.BY_ID(id.value),
        request,
        { silent: true },
      )
      return response.data
    },
    onSettled: () => {
      // Detail, participants and live hang from the same id.
      queryClient.invalidateQueries({ queryKey: RAFFLE_QUERY_KEYS.detail(id.value) })
      queryClient.invalidateQueries({ queryKey: RAFFLE_QUERY_KEYS.list() })
    },
  })
}

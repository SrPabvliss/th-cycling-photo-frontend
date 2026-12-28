import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import { RAFFLE_QUERY_KEYS } from '../../constants/query-keys'
import type { ISaveRaffleRequest } from '../../types/requests/save-raffle.request'

export function useCreateRaffle() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: ISaveRaffleRequest): Promise<{ id: string }> => {
      // The Created screen is the confirmation: no success toast on top of it.
      const response = await httpClient.post<{ id: string }>(API_ROUTES.RAFFLES.LIST, request, {
        silentSuccess: true,
      })
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RAFFLE_QUERY_KEYS.list() })
    },
  })
}

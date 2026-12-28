import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import { RAFFLE_QUERY_KEYS } from '../../constants/query-keys'

export function useDeleteRaffle() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string): Promise<{ id: string }> => {
      const response = await httpClient.delete<{ id: string }>(API_ROUTES.RAFFLES.BY_ID(id))
      return response.data
    },
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: RAFFLE_QUERY_KEYS.detail(id) })
      queryClient.invalidateQueries({ queryKey: RAFFLE_QUERY_KEYS.list() })
    },
  })
}

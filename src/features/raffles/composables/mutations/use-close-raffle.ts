import type { Ref } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import { RAFFLE_QUERY_KEYS } from '../../constants/query-keys'

/** Closes for good: no more rounds, rehearsal deleted. Every read of the raffle is asked again. */
export function useCloseRaffle(id: Ref<string>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (): Promise<{ closedAt: Date }> => {
      const response = await httpClient.post<{ closedAt: string }>(
        API_ROUTES.RAFFLES.CLOSE(id.value),
        {},
        { silent: true },
      )
      return { closedAt: new Date(response.data.closedAt) }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: RAFFLE_QUERY_KEYS.detail(id.value) })
      queryClient.invalidateQueries({ queryKey: RAFFLE_QUERY_KEYS.list() })
    },
  })
}

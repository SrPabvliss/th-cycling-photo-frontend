import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'
import { EVENT_QUERY_KEYS } from '../../constants/query-keys'

export function useUnpublishEvent(id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => httpClient.patch<{ id: string }>(API_ROUTES.EVENTS.UNPUBLISH(id)),
    // Also on failure: a refused call from a stale tab must refresh what the screen shows.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: EVENT_QUERY_KEYS.all() })
    },
  })
}

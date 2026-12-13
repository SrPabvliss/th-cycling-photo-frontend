import { useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter } from 'vue'
import { computed, toValue } from 'vue'

import { API_ROUTES } from '@/core/api/api-routes'
import { useSessionStore } from '@/core/auth/stores/session.store'
import { httpClient } from '@/core/http/axios-client'
import { RECAP_QUERY_KEYS } from '../../constants/query-keys'
import type { IApiMyRecapAvailability } from '../../types/responses/my-recap.response'

const FIVE_MINUTES = 5 * 60_000

/** Whether whoever is signed in has a recap of that year to open. */
export function useMyRecapAvailabilityQuery(year: number, enabled: MaybeRefOrGetter<boolean>) {
  const session = useSessionStore()

  return useQuery({
    queryKey: computed(() => RECAP_QUERY_KEYS.availability(year, session.currentUser?.id)),
    queryFn: async () => {
      // Silent: an entry that cannot be confirmed is simply not shown.
      const response = await httpClient.get<IApiMyRecapAvailability>(
        API_ROUTES.MY_RECAP.AVAILABILITY(year),
        { silent: true },
      )
      return response.data.available === true
    },
    enabled: () => toValue(enabled),
    staleTime: FIVE_MINUTES,
    retry: false,
  })
}

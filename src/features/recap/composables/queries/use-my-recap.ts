import { useQuery } from '@tanstack/vue-query'
import { computed } from 'vue'

import { API_ROUTES } from '@/core/api/api-routes'
import { useSessionStore } from '@/core/auth/stores/session.store'
import { httpClient } from '@/core/http/axios-client'
import { RECAP_QUERY_KEYS } from '../../constants/query-keys'
import { toMyRecap } from '../../mappers/my-recap.mapper'
import type { IApiMyRecap } from '../../types/responses/my-recap.response'

/** The links are signed for one hour; ten minutes before that they are asked for again. */
const FRESH_FOR_MS = 50 * 60_000

/** The recap of whoever is signed in, with signed links to its files. */
export function useMyRecapQuery(year: number) {
  const session = useSessionStore()

  return useQuery({
    queryKey: computed(() => RECAP_QUERY_KEYS.mine(year, session.currentUser?.id)),
    queryFn: async () => {
      // Silent: the recap screen says on the page what happened.
      const response = await httpClient.get<IApiMyRecap>(API_ROUTES.MY_RECAP.BASE(year), {
        silent: true,
      })
      return toMyRecap(response.data)
    },
    staleTime: FRESH_FOR_MS,
    // "No recap" is an answer, not a failure to insist on.
    retry: false,
  })
}

import { computed, type Ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import { RAFFLE_QUERY_KEYS } from '../../constants/query-keys'
import { toRaffleLive } from '../../mappers/raffle-live.mapper'
import type { RoundMode } from '../../types/raffle-enums'
import type { IApiRaffleLive } from '../../types/responses/raffle-live.response'

/** The live read. Without `mode` the server answers for the stage mode. Silent: errors stay off the stage. */
export function useRaffleLiveQuery(id: Ref<string>, mode?: Ref<RoundMode | undefined>) {
  return useQuery({
    queryKey: computed(() => RAFFLE_QUERY_KEYS.live(id.value, mode?.value)),
    queryFn: async () => {
      const params = mode?.value ? { mode: mode.value } : undefined
      const response = await httpClient.get<IApiRaffleLive>(API_ROUTES.RAFFLES.LIVE(id.value), {
        params,
        silent: true,
      })
      return toRaffleLive(response.data, Date.now())
    },
    enabled: computed(() => !!id.value),
    staleTime: 0,
    refetchOnWindowFocus: false,
  })
}

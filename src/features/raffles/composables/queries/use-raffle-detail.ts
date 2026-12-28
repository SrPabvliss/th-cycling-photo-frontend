import { computed, type Ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import { RAFFLE_QUERY_KEYS } from '../../constants/query-keys'
import { toRaffleDetail } from '../../mappers/raffle-detail.mapper'
import type { IApiRaffleDetail } from '../../types/responses/raffle-detail.response'

export function useRaffleDetailQuery(id: Ref<string>) {
  return useQuery({
    queryKey: computed(() => RAFFLE_QUERY_KEYS.detail(id.value)),
    queryFn: async () => {
      const response = await httpClient.get<IApiRaffleDetail>(API_ROUTES.RAFFLES.BY_ID(id.value), {
        silent: true,
      })
      return toRaffleDetail(response.data)
    },
    enabled: computed(() => !!id.value),
  })
}

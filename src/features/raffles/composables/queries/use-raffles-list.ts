import { useQuery } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import { RAFFLE_QUERY_KEYS } from '../../constants/query-keys'
import { toRaffleListItems } from '../../mappers/raffle-list.mapper'
import type { IApiRaffleListItem } from '../../types/responses/raffle-list.response'

export function useRafflesListQuery() {
  return useQuery({
    queryKey: RAFFLE_QUERY_KEYS.list(),
    queryFn: async () => {
      const response = await httpClient.get<IApiRaffleListItem[]>(API_ROUTES.RAFFLES.LIST, {
        silent: true,
      })
      return toRaffleListItems(response.data)
    },
  })
}

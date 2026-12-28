import { computed, type Ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import { RAFFLE_QUERY_KEYS } from '../../constants/query-keys'
import { toRaffleRecord } from '../../mappers/raffle-record.mapper'
import type { IApiRaffleRecord } from '../../types/responses/raffle-record.response'

/** The record of the raffle: frozen list, rules, live rounds and winners. Never contact data. */
export function useRaffleRecordQuery(id: Ref<string>) {
  return useQuery({
    queryKey: computed(() => RAFFLE_QUERY_KEYS.record(id.value)),
    queryFn: async () => {
      const response = await httpClient.get<IApiRaffleRecord>(API_ROUTES.RAFFLES.RECORD(id.value), {
        silent: true,
      })
      return toRaffleRecord(response.data)
    },
    enabled: computed(() => !!id.value),
  })
}

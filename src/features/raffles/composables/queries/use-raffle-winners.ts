import { computed, type Ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import { RAFFLE_QUERY_KEYS } from '../../constants/query-keys'
import { toRaffleWinners } from '../../mappers/raffle-winners.mapper'
import { clockOffsetMs } from '../../mappers/response-rules.mapper'
import type {
  IApiRaffleWinner,
  IRaffleWinnersRead,
} from '../../types/responses/raffle-winners.response'

/** How often the page reads again while a holder has a clock running: «quedan N h» stays right. */
const WAITING_REFRESH_MS = 60_000

/** One row per prize with its holder (live only), alternates, contact and follow-up notes. */
export function useRaffleWinnersQuery(id: Ref<string>) {
  return useQuery({
    queryKey: computed(() => RAFFLE_QUERY_KEYS.winners(id.value)),
    queryFn: async (): Promise<IRaffleWinnersRead> => {
      const response = await httpClient.get<IApiRaffleWinner[]>(
        API_ROUTES.RAFFLES.WINNERS(id.value),
        {
          silent: true,
        },
      )
      return {
        rows: toRaffleWinners(response.data),
        clockOffsetMs: clockOffsetMs(response.meta?.timestamp, Date.now()),
      }
    },
    enabled: computed(() => !!id.value),
    refetchInterval: (query) =>
      query.state.data?.rows.some((r) => r.winner?.deadlineAt && !r.winner.respondedAt)
        ? WAITING_REFRESH_MS
        : false,
  })
}

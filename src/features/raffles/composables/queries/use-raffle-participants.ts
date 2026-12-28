import { computed, type Ref } from 'vue'
import { keepPreviousData, useInfiniteQuery } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import { RAFFLE_QUERY_KEYS, type IRaffleParticipantFilters } from '../../constants/query-keys'
import { toRaffleParticipants } from '../../mappers/raffle-participants.mapper'
import type { IApiRaffleParticipant } from '../../types/responses/raffle-participants.response'

const LIMIT = 20

interface IPageParams {
  page: number
}

/** One row per person in ticket order; the list asks the next page as its end comes into view. */
export function useRaffleParticipantsQuery(
  id: Ref<string>,
  filters: Ref<IRaffleParticipantFilters>,
) {
  return useInfiniteQuery({
    queryKey: computed(() => RAFFLE_QUERY_KEYS.participants(id.value, filters.value)),
    initialPageParam: { page: 1 } satisfies IPageParams,
    queryFn: async ({ pageParam }: { pageParam: IPageParams }) => {
      const { search, minTickets, maxTickets } = filters.value
      const params: Record<string, unknown> = { page: pageParam.page, limit: LIMIT }
      if (search.trim()) params.search = search.trim()
      if (minTickets !== undefined) params.minTickets = minTickets
      if (maxTickets !== undefined) params.maxTickets = maxTickets

      const response = await httpClient.get<IApiRaffleParticipant[]>(
        API_ROUTES.RAFFLES.PARTICIPANTS(id.value),
        { params, silent: true },
      )
      return toRaffleParticipants(response.data, response.meta.pagination, {
        page: pageParam.page,
        limit: LIMIT,
      })
    },
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages
        ? ({ page: last.pagination.page + 1 } satisfies IPageParams)
        : undefined,
    enabled: computed(() => !!id.value),
    placeholderData: keepPreviousData,
  })
}

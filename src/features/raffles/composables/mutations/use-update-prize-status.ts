import type { Ref } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import { RAFFLE_QUERY_KEYS } from '../../constants/query-keys'
import type { PrizeStatus } from '../../types/raffle-enums'
import type { IUpdatePrizeStatusRequest } from '../../types/requests/update-prize-status.request'
import type { IApiPrizeStatusResult } from '../../types/responses/raffle-winners.response'

interface IPrizeStatusInput extends IUpdatePrizeStatusRequest {
  prizeId: string
}

/** Stays open after the close. The server adds the status note; the winners read brings it. */
export function useUpdatePrizeStatus(id: Ref<string>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ prizeId, status }: IPrizeStatusInput): Promise<IApiPrizeStatusResult> => {
      const response = await httpClient.patch<IApiPrizeStatusResult>(
        API_ROUTES.RAFFLES.PRIZE_STATUS(id.value, prizeId),
        { status } satisfies { status: PrizeStatus },
        { silent: true },
      )
      return response.data
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: RAFFLE_QUERY_KEYS.winners(id.value) })
      queryClient.invalidateQueries({ queryKey: RAFFLE_QUERY_KEYS.detail(id.value), exact: true })
    },
  })
}

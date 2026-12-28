import type { Ref } from 'vue'
import { useMutation } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import { toRaffleRound } from '../../mappers/raffle-live.mapper'
import type { ILiveStage } from '../../types/raffle-enums'
import type { IVoidRaffleRoundRequest } from '../../types/requests/void-raffle-round.request'
import type { IApiRaffleRound, IRaffleRound } from '../../types/responses/raffle-live.response'
import { useLiveStageCache } from './live-stage-cache'

interface IVoidRoundInput extends IVoidRaffleRoundRequest {
  roundId: string
}

/** The ticket goes back to the wheel; the round stays in the history as voided. */
export function useVoidRaffleRound(id: Ref<string>) {
  const cache = useLiveStageCache(id)

  return useMutation({
    mutationFn: async ({
      roundId,
      ...request
    }: IVoidRoundInput): Promise<{ round: IRaffleRound; stage: ILiveStage }> => {
      const response = await httpClient.post<{ round: IApiRaffleRound; stage: ILiveStage }>(
        API_ROUTES.RAFFLES.VOID_ROUND(id.value, roundId),
        request,
        { silent: true },
      )
      return { round: toRaffleRound(response.data.round), stage: response.data.stage }
    },
    onSuccess: (result) => cache.afterSuccess(result.stage),
    onError: cache.afterError,
  })
}

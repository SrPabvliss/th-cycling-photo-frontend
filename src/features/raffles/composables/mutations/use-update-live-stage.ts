import type { Ref } from 'vue'
import { useMutation } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import type { ILiveStage } from '../../types/raffle-enums'
import type { IUpdateLiveStageRequest } from '../../types/requests/update-live-stage.request'
import { useLiveStageCache } from './live-stage-cache'

/** Mode, prize, kind, «Mostrar ganadores» and «Seguir» (`clearResult`). */
export function useUpdateLiveStage(id: Ref<string>) {
  const cache = useLiveStageCache(id)

  return useMutation({
    mutationFn: async (request: IUpdateLiveStageRequest): Promise<ILiveStage> => {
      const response = await httpClient.patch<ILiveStage>(
        API_ROUTES.RAFFLES.STAGE(id.value),
        request,
        {
          silent: true,
        },
      )
      return response.data
    },
    onSuccess: cache.afterSuccess,
    onError: cache.afterError,
  })
}

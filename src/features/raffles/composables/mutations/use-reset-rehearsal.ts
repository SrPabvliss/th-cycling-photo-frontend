import type { Ref } from 'vue'
import { useMutation } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import type { ILiveStage } from '../../types/raffle-enums'
import { useLiveStageCache } from './live-stage-cache'

/** «Reiniciar ensayo»: deletes the rehearsal rounds, never the live ones. */
export function useResetRehearsal(id: Ref<string>) {
  const cache = useLiveStageCache(id)

  return useMutation({
    mutationFn: async (): Promise<{ deleted: number; stage: ILiveStage }> => {
      const response = await httpClient.delete<{ deleted: number; stage: ILiveStage }>(
        API_ROUTES.RAFFLES.ROUNDS(id.value),
        { params: { mode: 'rehearsal' }, silent: true },
      )
      return response.data
    },
    onSuccess: (result) => cache.afterSuccess(result.stage),
    onError: cache.afterError,
  })
}

import { computed, type Ref } from 'vue'
import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import { refDebounced } from '@vueuse/core'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import { RAFFLE_QUERY_KEYS } from '../../constants/query-keys'
import { toRafflePreview } from '../../mappers/raffle-preview.mapper'
import type { IPreviewRaffleRequest } from '../../types/requests/preview-raffle.request'
import type { IApiRafflePreview } from '../../types/responses/raffle-preview.response'

const PREVIEW_DEBOUNCE_MS = 300

/** Counts of the three ticket modes for the criteria on screen; `null` criteria ask nothing. */
export function useRafflePreviewQuery(criteria: Ref<IPreviewRaffleRequest | null>) {
  const debounced = refDebounced(criteria, PREVIEW_DEBOUNCE_MS)

  return useQuery({
    // Disabled while null, so the key never asks with it.
    queryKey: computed(() => RAFFLE_QUERY_KEYS.preview(debounced.value as IPreviewRaffleRequest)),
    queryFn: async () => {
      const body = debounced.value as IPreviewRaffleRequest
      const response = await httpClient.post<IApiRafflePreview>(API_ROUTES.RAFFLES.PREVIEW, body, {
        silent: true,
      })
      return toRafflePreview(response.data)
    },
    enabled: computed(() => debounced.value !== null),
    placeholderData: keepPreviousData,
  })
}

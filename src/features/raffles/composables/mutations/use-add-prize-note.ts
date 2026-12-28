import type { Ref } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'

import { RAFFLE_QUERY_KEYS } from '../../constants/query-keys'
import { toRaffleWinnerNote } from '../../mappers/raffle-winners.mapper'
import type { IAddPrizeNoteRequest } from '../../types/requests/add-prize-note.request'
import type {
  IApiRaffleWinnerNote,
  IRaffleWinnerNote,
} from '../../types/responses/raffle-winners.response'

interface IPrizeNoteInput extends IAddPrizeNoteRequest {
  prizeId: string
}

export function useAddPrizeNote(id: Ref<string>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ prizeId, text }: IPrizeNoteInput): Promise<IRaffleWinnerNote> => {
      const response = await httpClient.post<IApiRaffleWinnerNote>(
        API_ROUTES.RAFFLES.PRIZE_NOTES(id.value, prizeId),
        { text },
        { silent: true },
      )
      return toRaffleWinnerNote(response.data)
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: RAFFLE_QUERY_KEYS.winners(id.value) })
    },
  })
}

import { API_ROUTES } from '@/core/api/api-routes'

import type { RoundMode } from '../types/raffle-enums'
import type { IPreviewRaffleRequest } from '../types/requests/preview-raffle.request'

const BASE = API_ROUTES.RAFFLES.BASE

export interface IRaffleParticipantFilters {
  search: string
  minTickets?: number
  maxTickets?: number
}

export const RAFFLE_QUERY_KEYS = {
  all: () => [BASE] as const,
  list: () => [BASE, 'list'] as const,
  detail: (id: string) => [BASE, id] as const,
  preview: (criteria: IPreviewRaffleRequest) => [BASE, 'preview', criteria] as const,
  participants: (id: string, filters: IRaffleParticipantFilters) =>
    [BASE, id, 'participants', filters] as const,
  live: (id: string, mode?: RoundMode) => [BASE, id, 'live', mode ?? 'stage'] as const,
  winners: (id: string) => [BASE, id, 'winners'] as const,
  record: (id: string) => [BASE, id, 'record'] as const,
} as const

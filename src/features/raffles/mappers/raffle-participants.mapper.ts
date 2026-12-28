import type { IApiPagination } from '@/core/http/http-response.interface'
import { toPagination } from '@/core/http/pagination'

import type {
  IApiRaffleParticipant,
  IRaffleParticipant,
  IRaffleParticipantsPage,
} from '../types/responses/raffle-participants.response'

export function toRaffleParticipant(api: IApiRaffleParticipant): IRaffleParticipant {
  return {
    userId: api.userId,
    firstName: api.firstName,
    lastName: api.lastName,
    place: api.place,
    email: api.email,
    phone: api.phone,
    ticketCount: api.ticketCount,
    ranges: api.ranges.map((range) => ({ ...range })),
  }
}

export function toRaffleParticipants(
  apiList: IApiRaffleParticipant[],
  pagination: IApiPagination | undefined,
  page: { page: number; limit: number },
): IRaffleParticipantsPage {
  const items = apiList.map(toRaffleParticipant)
  return {
    items,
    pagination: toPagination(pagination, { ...page, itemsCount: items.length }),
  }
}

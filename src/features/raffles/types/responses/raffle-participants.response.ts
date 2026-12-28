import type { IPagination } from '@/core/http/pagination'

interface IRaffleTicketRange {
  from: number
  to: number
  gifted: boolean
}

export interface IApiRaffleParticipant {
  userId: string
  firstName: string
  lastName: string
  place: string | null
  email: string | null
  phone: string | null
  ticketCount: number
  ranges: IRaffleTicketRange[]
}

export type IRaffleTicketRangeItem = IRaffleTicketRange

export interface IRaffleParticipant {
  userId: string
  firstName: string
  lastName: string
  place: string | null
  email: string | null
  phone: string | null
  ticketCount: number
  ranges: IRaffleTicketRange[]
}

export interface IRaffleParticipantsPage {
  items: IRaffleParticipant[]
  pagination: IPagination
}

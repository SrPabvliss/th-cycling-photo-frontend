import type { ResponseWindow, TicketMode } from '../raffle-enums'

export interface ISaveRafflePrizeRequest {
  /** Kept on an existing prize so the backend keeps its id. */
  id?: string
  name: string
  /** Omitted: keep the current photo. `null`: remove it. A key: the new photo. */
  photoKey?: string | null
}

/** Body of `POST /raffles` and of `PATCH /raffles/:id` (full replace). */
export interface ISaveRaffleRequest {
  name: string
  /** ISO instant. */
  scheduledAt: string
  /** Calendar day `YYYY-MM-DD`. */
  paidFrom: string
  paidTo: string
  allEvents: boolean
  eventIds: string[]
  includeGifted: boolean
  ticketMode: TicketMode
  prizes: ISaveRafflePrizeRequest[]
  responseWindow: ResponseWindow
  responseMinutes: number
  alternatesPerPrize: number
}

import type { IModeCount, TicketMode } from '../raffle-enums'

interface IApiRafflePreviewEvent {
  id: string
  name: string
  /** Calendar day `YYYY-MM-DD`. */
  startDate: string
  endDate: string
  place: string | null
  orders: number
}

export interface IApiRafflePreview {
  modes: Record<TicketMode, IModeCount>
  events: IApiRafflePreviewEvent[]
}

export type IRafflePreviewEvent = IApiRafflePreviewEvent

export interface IRafflePreview {
  modes: Record<TicketMode, IModeCount>
  events: IRafflePreviewEvent[]
}

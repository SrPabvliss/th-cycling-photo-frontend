import type {
  IResponseRules,
  ListState,
  PrizeStatus,
  RaffleStatus,
  TicketMode,
} from '../raffle-enums'

interface IRaffleDetailCounts {
  people: number
  tickets: number
  ticketsToday: number
}

interface IRaffleTicketsPerPerson {
  tickets: number
  people: number
}

interface IRaffleDetailEvent {
  id: string
  name: string
  orders: number
}

interface IRaffleDetailPrize {
  id: string
  position: number
  name: string
  photoUrl: string | null
  status: PrizeStatus
  hasWinner: boolean
}

interface IRaffleRoundCounts {
  live: number
  liveVoided: number
  rehearsal: number
}

export interface IApiRaffleDetail {
  id: string
  name: string
  scheduledAt: string
  paidFrom: string
  paidTo: string
  allEvents: boolean
  eventIds: string[]
  includeGifted: boolean
  ticketMode: TicketMode
  status: RaffleStatus
  editable: boolean
  deletable: boolean
  frozenAt: string | null
  closedAt: string | null
  listState: ListState
  checkedAt: string
  counts: IRaffleDetailCounts
  /** Ascending by tickets. */
  ticketsPerPerson: IRaffleTicketsPerPerson[]
  /** Contributing events (all events) or the chosen ones. */
  events: IRaffleDetailEvent[]
  prizes: IRaffleDetailPrize[]
  rounds: IRaffleRoundCounts
  /** Missing on a server older than the setting: the mapper fills the defaults. */
  response?: IResponseRules
}

export type IRaffleDetailPrizeItem = IRaffleDetailPrize
export type IRaffleDetailEventItem = IRaffleDetailEvent

export interface IRaffleDetail {
  id: string
  name: string
  scheduledAt: Date
  /** Calendar day `YYYY-MM-DD`. */
  paidFrom: string
  paidTo: string
  allEvents: boolean
  eventIds: string[]
  includeGifted: boolean
  ticketMode: TicketMode
  status: RaffleStatus
  editable: boolean
  deletable: boolean
  frozenAt: Date | null
  closedAt: Date | null
  listState: ListState
  checkedAt: Date
  counts: IRaffleDetailCounts
  ticketsPerPerson: IRaffleTicketsPerPerson[]
  events: IRaffleDetailEvent[]
  prizes: IRaffleDetailPrize[]
  rounds: IRaffleRoundCounts
  response: IResponseRules
}

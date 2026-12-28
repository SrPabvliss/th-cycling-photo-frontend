import type {
  IResponseRules,
  ReleaseReason,
  RoundKind,
  TicketMode,
  VoidReason,
} from '../raffle-enums'

interface IApiRaffleRecordRaffle {
  id: string
  name: string
  scheduledAt: string
  frozenAt: string | null
  closedAt: string | null
  paidFrom: string
  paidTo: string
  allEvents: boolean
  eventNames: string[]
  includeGifted: boolean
  ticketMode: TicketMode
  response?: IResponseRules
}

interface IApiRaffleRecordTicket {
  number: number
  firstName: string
  lastName: string
  place: string | null
  eventName: string
  effectiveAt: string
  gifted: boolean
}

interface IApiRaffleRecordRound {
  seq: number
  createdAt: string
  kind: RoundKind
  prizePosition: number | null
  prizeName: string | null
  ticketNumber: number
  firstName: string
  lastName: string
  place: string | null
  /** File name of the photo picked in the spin; missing on an older server. */
  photoFilename?: string | null
  voidedAt: string | null
  voidReason: VoidReason | null
  voidNote: string | null
  alternateRank?: number | null
  respondedAt?: string | null
  releasedAt?: string | null
  releaseReason?: ReleaseReason | null
}

interface IRaffleRecordWinner {
  prizePosition: number
  prizeName: string
  ticketNumber: number
  firstName: string
  lastName: string
  place: string | null
  photoFilename?: string | null
  /** The final holder is an alternate the prize passed to. */
  isAlternate?: boolean
}

export interface IApiRaffleRecord {
  raffle: IApiRaffleRecordRaffle
  tickets: IApiRaffleRecordTicket[]
  /** Live only, voided included. */
  rounds: IApiRaffleRecordRound[]
  winners: IRaffleRecordWinner[]
}

export interface IRaffleRecord {
  raffle: Omit<IApiRaffleRecordRaffle, 'scheduledAt' | 'frozenAt' | 'closedAt' | 'response'> & {
    scheduledAt: Date
    frozenAt: Date | null
    closedAt: Date | null
    response: IResponseRules
  }
  tickets: (Omit<IApiRaffleRecordTicket, 'effectiveAt'> & { effectiveAt: Date })[]
  rounds: (Omit<
    IApiRaffleRecordRound,
    'createdAt' | 'voidedAt' | 'alternateRank' | 'respondedAt' | 'releasedAt' | 'releaseReason'
  > & {
    createdAt: Date
    voidedAt: Date | null
    alternateRank: number | null
    respondedAt: Date | null
    releasedAt: Date | null
    releaseReason: ReleaseReason | null
  })[]
  winners: (Omit<IRaffleRecordWinner, 'isAlternate'> & { isAlternate: boolean })[]
}

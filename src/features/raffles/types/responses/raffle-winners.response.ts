import type { IResponseRules, PrizeStatus } from '../raffle-enums'
import type {
  IApiRaffleAlternate,
  IApiRaffleReleased,
  IRaffleAlternate,
  IRaffleReleased,
} from './raffle-live.response'

interface IRaffleWinnerPrize {
  id: string
  position: number
  name: string
  photoUrl: string | null
  status: PrizeStatus
}

export interface IApiRaffleWinnerNote {
  id: string
  text: string
  isStatusChange: boolean
  createdAt: string
  authorName: string
}

interface IApiRaffleWinnerPerson {
  roundId: string
  roundSeq: number
  wonAt: string
  ticketNumber: number
  firstName: string
  lastName: string
  place: string | null
  eventName: string
  email: string | null
  phone: string | null
  bibNumber: string | null
  /** The photo that won, picked in the spin; missing on an older server. */
  photoUrl?: string | null
  photoFilename?: string | null
  paidAt: string
  ticketNumbers: number[]
  deadlineAt?: string | null
  respondedAt?: string | null
  isAlternate?: boolean
  alternateRank?: number | null
}

/** One per prize, position ascending, live mode only. `winner` is the holder. */
export interface IApiRaffleWinner {
  prize: IRaffleWinnerPrize
  winner: IApiRaffleWinnerPerson | null
  /** Oldest first. */
  notes: IApiRaffleWinnerNote[]
  alternates?: IApiRaffleAlternate[]
  released?: IApiRaffleReleased[]
  response?: IResponseRules
}

export interface IRaffleWinnerNote {
  id: string
  text: string
  isStatusChange: boolean
  createdAt: Date
  authorName: string
}

export interface IRaffleWinnerPerson {
  roundId: string
  roundSeq: number
  wonAt: Date
  ticketNumber: number
  firstName: string
  lastName: string
  place: string | null
  eventName: string
  email: string | null
  phone: string | null
  bibNumber: string | null
  /** Watermarked photo that won: it tells which rider of a group order won. */
  photoUrl: string | null
  photoFilename: string | null
  paidAt: Date
  ticketNumbers: number[]
  deadlineAt: Date | null
  respondedAt: Date | null
  isAlternate: boolean
  alternateRank: number | null
}

export interface IRaffleWinner {
  prize: IRaffleWinnerPrize
  winner: IRaffleWinnerPerson | null
  notes: IRaffleWinnerNote[]
  alternates: IRaffleAlternate[]
  released: IRaffleReleased[]
  response: IResponseRules
}

/** The winners read with the offset of the server clock (from the answer's `meta.timestamp`). */
export interface IRaffleWinnersRead {
  rows: IRaffleWinner[]
  clockOffsetMs: number
}

export interface IApiPrizeStatusResult {
  id: string
  status: PrizeStatus
}

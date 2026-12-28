import type {
  ILiveStage,
  IResponseRules,
  RaffleStatus,
  ReleaseReason,
  RoundKind,
  RoundMode,
  VoidReason,
} from '../raffle-enums'

export interface IApiRaffleRound {
  id: string
  mode: RoundMode
  seq: number
  kind: RoundKind
  prizeId: string | null
  ticketNumber: number
  firstName: string
  lastName: string
  place: string | null
  eventName: string
  /** The photo picked in the spin; missing on an older server. */
  photoUrl?: string | null
  createdAt: string
  voidedAt: string | null
  voidReason: VoidReason | null
  voidNote: string | null
  /** The «Si no responde» fields: missing on an older server, read as null. */
  deadlineAt?: string | null
  respondedAt?: string | null
  releasedAt?: string | null
  releaseReason?: ReleaseReason | null
}

interface IApiRaffleLiveWinner {
  roundId: string
  ticketNumber: number
  firstName: string
  lastName: string
  place: string | null
  deadlineAt?: string | null
  respondedAt?: string | null
  isAlternate?: boolean
  alternateRank?: number | null
}

/** An alternate still waiting its turn (spun live, never promoted). */
export interface IApiRaffleAlternate {
  roundId: string
  rank: number
  ticketNumber: number
  firstName: string
  lastName: string
  place: string | null
}

/** A holder that did not answer and was released. */
export interface IApiRaffleReleased {
  roundId: string
  ticketNumber: number
  firstName: string
  lastName: string
  releasedAt: string
}

interface IApiRaffleLivePrize {
  id: string
  position: number
  name: string
  photoUrl: string | null
  /** The holder: the prize winner, or the alternate the prize passed to. */
  winner: IApiRaffleLiveWinner | null
  alternates?: IApiRaffleAlternate[]
  released?: IApiRaffleReleased[]
}

export interface IApiRaffleLive {
  id: string
  name: string
  status: RaffleStatus
  frozen: boolean
  closed: boolean
  mode: RoundMode
  stage: ILiveStage
  prizes: IApiRaffleLivePrize[]
  /** The base list is numbered 1..ticketCount. */
  ticketCount: number
  /** Numbers still on the wheel for `mode`, ascending. */
  pool: number[]
  poolPeople: number
  /** All rounds of `mode`, voided included, seq ascending. */
  rounds: IApiRaffleRound[]
  remoteConnected: boolean
  serverTime: string
  response?: IResponseRules
}

export interface IApiSpinResult {
  round: IApiRaffleRound
  stage: ILiveStage
  poolCount: number
  /** Base list size at spin time (after the freeze, when this spin froze it). */
  ticketCount: number
}

/** `POST /raffles/:id/rounds/:roundId/release`. */
export interface IApiReleaseResult {
  round: IApiRaffleRound
  stage: ILiveStage
  promoted: IApiRaffleRound | null
}

export interface IRaffleRound {
  id: string
  mode: RoundMode
  seq: number
  kind: RoundKind
  prizeId: string | null
  ticketNumber: number
  firstName: string
  lastName: string
  place: string | null
  eventName: string
  /** Watermarked photo that won: the ticket's own, or one picked among those of the ticket. */
  photoUrl: string | null
  createdAt: Date
  voidedAt: Date | null
  voidReason: VoidReason | null
  voidNote: string | null
  deadlineAt: Date | null
  respondedAt: Date | null
  releasedAt: Date | null
  releaseReason: ReleaseReason | null
}

export interface IRaffleLiveHolder {
  roundId: string
  ticketNumber: number
  firstName: string
  lastName: string
  place: string | null
  deadlineAt: Date | null
  respondedAt: Date | null
  isAlternate: boolean
  alternateRank: number | null
}

export type IRaffleAlternate = IApiRaffleAlternate

export interface IRaffleReleased {
  roundId: string
  ticketNumber: number
  firstName: string
  lastName: string
  releasedAt: Date
}

export interface IRaffleLivePrizeItem {
  id: string
  position: number
  name: string
  photoUrl: string | null
  winner: IRaffleLiveHolder | null
  /** Waiting alternates, rank ascending. */
  alternates: IRaffleAlternate[]
  /** Released holders, oldest first. */
  released: IRaffleReleased[]
}

export interface IRaffleLive {
  id: string
  name: string
  status: RaffleStatus
  frozen: boolean
  closed: boolean
  mode: RoundMode
  stage: ILiveStage
  prizes: IRaffleLivePrizeItem[]
  ticketCount: number
  pool: number[]
  poolPeople: number
  rounds: IRaffleRound[]
  remoteConnected: boolean
  serverTime: Date
  /** Server clock minus this device's clock when the read arrived: the clocks count with it. */
  clockOffsetMs: number
  response: IResponseRules
}

export interface ISpinResult {
  round: IRaffleRound
  stage: ILiveStage
  poolCount: number
  ticketCount: number
}

export interface IRaffleReleaseResult {
  round: IRaffleRound
  stage: ILiveStage
  promoted: IRaffleRound | null
}

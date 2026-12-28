/** Enum values travel as the backend's Prisma enum strings (API contract of the raffles plan). */
export type TicketMode = 'per_person' | 'per_order' | 'per_photo'
export type RoundMode = 'rehearsal' | 'live'
export type RoundKind = 'elimination' | 'prize' | 'alternate'
export type VoidReason = 'accidental' | 'not_eligible' | 'other'
export type PrizeStatus = 'to_contact' | 'contacted' | 'confirmed' | 'delivered' | 'undeliverable'
export type RaffleStatus = 'ready' | 'in_progress' | 'closed'
export type ListState = 'updating' | 'complete' | 'frozen'
/** When a winner has to answer: within the stream, or within hours or days with alternates. */
/** `manual`: «No hacer nada», no deadline and no alternates; the organiser decides afterwards. */
export type ResponseWindow = 'during_live' | 'after_live' | 'manual'
export type ReleaseReason = 'no_response'

/** «Si un ganador no responde»: one setting per raffle. */
export interface IResponseRules {
  window: ResponseWindow
  /** `during_live`: 1–180. `after_live`: 60–43 200 (1 hour to 30 days). */
  minutes: number
  /** 0 in `during_live`; 1 or 2 in `after_live`. */
  alternatesPerPrize: number
}

/** Raffles created before the setting existed answer like this. */
export const DEFAULT_RESPONSE_RULES: IResponseRules = {
  window: 'during_live',
  minutes: 10,
  alternatesPerPrize: 0,
}

export interface IModeCount {
  tickets: number
  people: number
}

export interface ILiveStage {
  mode: RoundMode
  prizeId: string | null
  kind: RoundKind
  showWinners: boolean
  resultRoundId: string | null
}

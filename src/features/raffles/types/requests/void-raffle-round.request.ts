import type { VoidReason } from '../raffle-enums'

/** Body of `POST /raffles/:id/rounds/:roundId/void`. */
export interface IVoidRaffleRoundRequest {
  reason: VoidReason
  note?: string
}

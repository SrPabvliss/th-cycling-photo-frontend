import type { RoundKind, RoundMode } from '../raffle-enums'

/** Body of `POST /raffles/:id/rounds`. `prizeId` is required when `kind` is `prize`. */
export interface ISpinRaffleRequest {
  mode: RoundMode
  kind: RoundKind
  prizeId?: string
}

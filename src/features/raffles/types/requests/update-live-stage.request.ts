import type { RoundKind, RoundMode } from '../raffle-enums'

/** Body of `PATCH /raffles/:id/stage`. `clearResult` is the «Seguir» action. */
export interface IUpdateLiveStageRequest {
  mode?: RoundMode
  prizeId?: string
  kind?: RoundKind
  showWinners?: boolean
  clearResult?: boolean
  /** With `clearResult`: the result the screen is clearing, so a late tap never wipes a newer one. */
  expectedResultRoundId?: string
}

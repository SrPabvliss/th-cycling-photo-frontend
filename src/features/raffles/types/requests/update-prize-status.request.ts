import type { PrizeStatus } from '../raffle-enums'

/** Body of `PATCH /raffles/:id/prizes/:prizeId/status`. */
export interface IUpdatePrizeStatusRequest {
  status: PrizeStatus
}

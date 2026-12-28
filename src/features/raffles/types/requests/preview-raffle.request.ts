/** Body of `POST /raffles/preview`. */
export interface IPreviewRaffleRequest {
  /** Calendar day `YYYY-MM-DD`. */
  paidFrom: string
  paidTo: string
  allEvents: boolean
  eventIds: string[]
  includeGifted: boolean
}

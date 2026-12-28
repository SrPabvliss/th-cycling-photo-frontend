import type { RaffleStatus } from '../raffle-enums'

export interface IApiRaffleListItem {
  id: string
  name: string
  scheduledAt: string
  paidFrom: string
  paidTo: string
  status: RaffleStatus
  people: number
  tickets: number
  prizes: number
}

export interface IRaffleListItem {
  id: string
  name: string
  scheduledAt: Date
  /** Calendar day `YYYY-MM-DD`. */
  paidFrom: string
  paidTo: string
  status: RaffleStatus
  people: number
  tickets: number
  prizes: number
}

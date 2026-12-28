import type {
  IApiRaffleWinner,
  IApiRaffleWinnerNote,
  IRaffleWinner,
  IRaffleWinnerNote,
} from '../types/responses/raffle-winners.response'
import { toRaffleAlternates, toRaffleReleased } from './raffle-live.mapper'
import { toOptionalDate, toResponseRules } from './response-rules.mapper'

export function toRaffleWinnerNote(api: IApiRaffleWinnerNote): IRaffleWinnerNote {
  return { ...api, createdAt: new Date(api.createdAt) }
}

export function toRaffleWinners(api: IApiRaffleWinner[]): IRaffleWinner[] {
  return [...api]
    .sort((a, b) => a.prize.position - b.prize.position)
    .map((row) => ({
      prize: { ...row.prize },
      winner: row.winner
        ? {
            ...row.winner,
            wonAt: new Date(row.winner.wonAt),
            photoUrl: row.winner.photoUrl ?? null,
            photoFilename: row.winner.photoFilename ?? null,
            paidAt: new Date(row.winner.paidAt),
            ticketNumbers: [...row.winner.ticketNumbers].sort((a, b) => a - b),
            deadlineAt: toOptionalDate(row.winner.deadlineAt),
            respondedAt: toOptionalDate(row.winner.respondedAt),
            isAlternate: row.winner.isAlternate ?? false,
            alternateRank: row.winner.alternateRank ?? null,
          }
        : null,
      notes: row.notes.map(toRaffleWinnerNote),
      alternates: toRaffleAlternates(row.alternates),
      released: toRaffleReleased(row.released),
      response: toResponseRules(row.response),
    }))
}

import type { IApiRaffleRecord, IRaffleRecord } from '../types/responses/raffle-record.response'
import { toOptionalDate as toDate, toResponseRules } from './response-rules.mapper'

export function toRaffleRecord(api: IApiRaffleRecord): IRaffleRecord {
  return {
    raffle: {
      ...api.raffle,
      eventNames: [...api.raffle.eventNames],
      scheduledAt: new Date(api.raffle.scheduledAt),
      frozenAt: toDate(api.raffle.frozenAt),
      closedAt: toDate(api.raffle.closedAt),
      response: toResponseRules(api.raffle.response),
    },
    tickets: [...api.tickets]
      .sort((a, b) => a.number - b.number)
      .map((t) => ({ ...t, effectiveAt: new Date(t.effectiveAt) })),
    rounds: [...api.rounds]
      .sort((a, b) => a.seq - b.seq)
      .map((r) => ({
        ...r,
        createdAt: new Date(r.createdAt),
        voidedAt: toDate(r.voidedAt),
        alternateRank: r.alternateRank ?? null,
        respondedAt: toDate(r.respondedAt),
        releasedAt: toDate(r.releasedAt),
        releaseReason: r.releaseReason ?? null,
      })),
    winners: [...api.winners]
      .sort((a, b) => a.prizePosition - b.prizePosition)
      .map((w) => ({ ...w, isAlternate: w.isAlternate ?? false })),
  }
}

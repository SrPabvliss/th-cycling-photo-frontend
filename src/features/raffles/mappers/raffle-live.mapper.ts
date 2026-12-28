import type {
  IApiRaffleAlternate,
  IApiRaffleLive,
  IApiRaffleReleased,
  IApiRaffleRound,
  IApiReleaseResult,
  IApiSpinResult,
  IRaffleAlternate,
  IRaffleLive,
  IRaffleReleased,
  IRaffleReleaseResult,
  IRaffleRound,
  ISpinResult,
} from '../types/responses/raffle-live.response'
import { clockOffsetMs, toOptionalDate, toResponseRules } from './response-rules.mapper'

export function toRaffleRound(api: IApiRaffleRound): IRaffleRound {
  return {
    ...api,
    photoUrl: api.photoUrl ?? null,
    createdAt: new Date(api.createdAt),
    voidedAt: toOptionalDate(api.voidedAt),
    deadlineAt: toOptionalDate(api.deadlineAt),
    respondedAt: toOptionalDate(api.respondedAt),
    releasedAt: toOptionalDate(api.releasedAt),
    releaseReason: api.releaseReason ?? null,
  }
}

export function toRaffleAlternates(
  api: IApiRaffleAlternate[] | null | undefined,
): IRaffleAlternate[] {
  return [...(api ?? [])].sort((a, b) => a.rank - b.rank).map((a) => ({ ...a }))
}

export function toRaffleReleased(api: IApiRaffleReleased[] | null | undefined): IRaffleReleased[] {
  return (api ?? [])
    .map((r) => ({ ...r, releasedAt: new Date(r.releasedAt) }))
    .sort((a, b) => a.releasedAt.getTime() - b.releasedAt.getTime())
}

/** `receivedAt`: this device's clock when the answer arrived, for the offset of the clocks. */
export function toRaffleLive(api: IApiRaffleLive, receivedAt: number = Date.now()): IRaffleLive {
  return {
    id: api.id,
    name: api.name,
    status: api.status,
    frozen: api.frozen,
    closed: api.closed,
    mode: api.mode,
    stage: { ...api.stage },
    prizes: [...api.prizes]
      .sort((a, b) => a.position - b.position)
      .map((prize) => ({
        id: prize.id,
        position: prize.position,
        name: prize.name,
        photoUrl: prize.photoUrl,
        winner: prize.winner
          ? {
              roundId: prize.winner.roundId,
              ticketNumber: prize.winner.ticketNumber,
              firstName: prize.winner.firstName,
              lastName: prize.winner.lastName,
              place: prize.winner.place,
              deadlineAt: toOptionalDate(prize.winner.deadlineAt),
              respondedAt: toOptionalDate(prize.winner.respondedAt),
              isAlternate: prize.winner.isAlternate ?? false,
              alternateRank: prize.winner.alternateRank ?? null,
            }
          : null,
        alternates: toRaffleAlternates(prize.alternates),
        released: toRaffleReleased(prize.released),
      })),
    ticketCount: api.ticketCount,
    pool: [...api.pool],
    poolPeople: api.poolPeople,
    rounds: api.rounds.map(toRaffleRound),
    remoteConnected: api.remoteConnected,
    serverTime: new Date(api.serverTime),
    clockOffsetMs: clockOffsetMs(api.serverTime, receivedAt),
    response: toResponseRules(api.response),
  }
}

export function toSpinResult(api: IApiSpinResult): ISpinResult {
  return {
    round: toRaffleRound(api.round),
    stage: { ...api.stage },
    poolCount: api.poolCount,
    ticketCount: api.ticketCount,
  }
}

export function toReleaseResult(api: IApiReleaseResult): IRaffleReleaseResult {
  return {
    round: toRaffleRound(api.round),
    stage: { ...api.stage },
    promoted: api.promoted ? toRaffleRound(api.promoted) : null,
  }
}

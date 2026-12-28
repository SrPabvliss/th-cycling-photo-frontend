import type { IApiRaffleDetail, IRaffleDetail } from '../types/responses/raffle-detail.response'
import { toResponseRules } from './response-rules.mapper'

const toDate = (value: string | null): Date | null => (value ? new Date(value) : null)

export function toRaffleDetail(api: IApiRaffleDetail): IRaffleDetail {
  return {
    id: api.id,
    name: api.name,
    scheduledAt: new Date(api.scheduledAt),
    paidFrom: api.paidFrom,
    paidTo: api.paidTo,
    allEvents: api.allEvents,
    eventIds: [...api.eventIds],
    includeGifted: api.includeGifted,
    ticketMode: api.ticketMode,
    status: api.status,
    editable: api.editable,
    deletable: api.deletable,
    frozenAt: toDate(api.frozenAt),
    closedAt: toDate(api.closedAt),
    listState: api.listState,
    checkedAt: new Date(api.checkedAt),
    counts: { ...api.counts },
    ticketsPerPerson: api.ticketsPerPerson.map((row) => ({ ...row })),
    events: api.events.map((event) => ({ ...event })),
    prizes: [...api.prizes].sort((a, b) => a.position - b.position).map((prize) => ({ ...prize })),
    rounds: { ...api.rounds },
    response: toResponseRules(api.response),
  }
}

import type { IApiRaffleListItem, IRaffleListItem } from '../types/responses/raffle-list.response'

export function toRaffleListItem(api: IApiRaffleListItem): IRaffleListItem {
  return {
    id: api.id,
    name: api.name,
    scheduledAt: new Date(api.scheduledAt),
    paidFrom: api.paidFrom,
    paidTo: api.paidTo,
    status: api.status,
    people: api.people,
    tickets: api.tickets,
    prizes: api.prizes,
  }
}

export function toRaffleListItems(apiList: IApiRaffleListItem[]): IRaffleListItem[] {
  return apiList.map(toRaffleListItem)
}

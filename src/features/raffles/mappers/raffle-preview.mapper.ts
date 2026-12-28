import type { IApiRafflePreview, IRafflePreview } from '../types/responses/raffle-preview.response'

export function toRafflePreview(api: IApiRafflePreview): IRafflePreview {
  return {
    modes: {
      per_person: { ...api.modes.per_person },
      per_order: { ...api.modes.per_order },
      per_photo: { ...api.modes.per_photo },
    },
    events: api.events.map((event) => ({ ...event })),
  }
}

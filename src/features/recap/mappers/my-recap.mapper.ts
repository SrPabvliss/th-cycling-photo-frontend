import type { IApiMyRecap, IMyRecap } from '../types/responses/my-recap.response'

export function toMyRecap(api: IApiMyRecap): IMyRecap {
  return {
    year: api.year,
    kind: api.kind,
    name: api.name,
    video: { play: api.video.play, share: api.video.share },
    cards: api.cards.map((card) => ({ url: card.url, alt: card.alt, kind: card.kind })),
    fan: [...api.fan],
    expiresAt: api.expiresAt,
  }
}

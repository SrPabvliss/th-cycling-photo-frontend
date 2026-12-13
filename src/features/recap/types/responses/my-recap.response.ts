export type IApiRecapKind = 'con' | 'sin'
export type IApiRecapCardKind = 'revista' | 'pasaporte' | 'afiche' | 'mosaico'

export interface IApiMyRecap {
  year: number
  kind: IApiRecapKind
  name: string
  video: { play: string; share: string }
  cards: { url: string; alt: string; kind: IApiRecapCardKind }[]
  fan: string[]
  expiresAt: string
}

export interface IApiMyRecapAvailability {
  available: boolean
}

export type IRecapKind = IApiRecapKind
export type IRecapCardKind = IApiRecapCardKind

/** One person's recap: what the player needs, with links that stop working at `expiresAt`. */
export interface IMyRecap {
  year: number
  kind: IRecapKind
  name: string
  video: { play: string; share: string }
  cards: { url: string; alt: string; kind: IRecapCardKind }[]
  fan: string[]
  expiresAt: string
}

import { computed, reactive, ref, type ComputedRef } from 'vue'

import { PRIZE_PHOTO_UPLOAD_ERROR, RAFFLE_FORM_ERROR } from '../constants/raffle-copy'
import {
  DEFAULT_RESPONSE_RULES,
  type IResponseRules,
  type ResponseWindow,
  type TicketMode,
} from '../types/raffle-enums'
import type { IPreviewRaffleRequest } from '../types/requests/preview-raffle.request'
import type {
  ISaveRafflePrizeRequest,
  ISaveRaffleRequest,
} from '../types/requests/save-raffle.request'
import type { IRaffleDetail } from '../types/responses/raffle-detail.response'

/** The Titan TV year: paid orders from 1-ene to 25-dic count by default. */
export const DEFAULT_PAID_FROM = '2026-01-01'
export const DEFAULT_PAID_TO = '2026-12-25'

/** The live starts at 20:00 of the chosen day unless another time is picked. */
export const DEFAULT_LIVE_TIME = '20:00:00'

export type ResponseUnit = 'hours' | 'days'

const MINUTES_PER: Record<ResponseUnit, number> = { hours: 60, days: 1440 }

/** `after_live`: from 1 hour to 30 days. */
export const AFTER_LIVE_MIN_MINUTES = 60
export const AFTER_LIVE_MAX_MINUTES = 43_200
const DURING_LIVE_MAX_MINUTES = 180
const MINUTE_LIMITS: Record<ResponseWindow, [number, number]> = {
  during_live: [1, DURING_LIVE_MAX_MINUTES],
  after_live: [AFTER_LIVE_MIN_MINUTES, AFTER_LIVE_MAX_MINUTES],
  manual: [1, AFTER_LIVE_MAX_MINUTES],
}
/** What «Después del directo» offers first (board NR-CrearB). */
const DEFAULT_AFTER_AMOUNT = 48
const DEFAULT_ALTERNATES = 1
const MINUTE_MS = 60_000

export interface IRafflePrizeDraft {
  /** Local key for the list; never sent. */
  key: string
  id?: string
  name: string
  /** `undefined`: unchanged. `null`: removed. A string: the key of a new upload. */
  photoKey?: string | null
  photoPreviewUrl: string | null
  uploading: boolean
  /** The last upload failed: said next to the photo until another is picked. */
  uploadError: string | null
}

export interface IRaffleFormState {
  name: string
  /** Timestamp of the live, as the date picker gives it. */
  scheduledAt: number | null
  paidFrom: string
  paidTo: string
  allEvents: boolean
  eventIds: string[]
  includeGifted: boolean
  ticketMode: TicketMode
  prizes: IRafflePrizeDraft[]
  responseWindow: ResponseWindow
  /** `during_live`: the chosen minutes. */
  duringMinutes: number
  /** `after_live`: how many hours or days, as typed. */
  afterAmount: number | null
  afterUnit: ResponseUnit
  alternatesPerPrize: number
}

export type RaffleFormStep = 1 | 2 | 3 | 4

/** From this many whole days the form shows days; below, hours (`2880` → 48 hours). */
const DAYS_FROM = 3

/** Hours or days, whichever reads the minutes whole (`4320` → 3 days, `2880` → 48 hours). */
export function splitAfterLiveMinutes(minutes: number): { amount: number; unit: ResponseUnit } {
  if (minutes % MINUTES_PER.days === 0 && minutes >= DAYS_FROM * MINUTES_PER.days) {
    return { amount: minutes / MINUTES_PER.days, unit: 'days' }
  }
  return { amount: Math.round(minutes / MINUTES_PER.hours), unit: 'hours' }
}

export function useRaffleForm(initial?: IRaffleDetail) {
  let seq = 0
  const nextKey = () => `prize-${++seq}`

  const emptyPrize = (): IRafflePrizeDraft => ({
    key: nextKey(),
    name: '',
    photoPreviewUrl: null,
    uploading: false,
    uploadError: null,
  })

  const state = reactive<IRaffleFormState>({
    name: '',
    scheduledAt: null,
    paidFrom: DEFAULT_PAID_FROM,
    paidTo: DEFAULT_PAID_TO,
    allEvents: true,
    eventIds: [],
    includeGifted: false,
    ticketMode: 'per_order',
    prizes: [emptyPrize()],
    responseWindow: DEFAULT_RESPONSE_RULES.window,
    duringMinutes: DEFAULT_RESPONSE_RULES.minutes,
    afterAmount: DEFAULT_AFTER_AMOUNT,
    afterUnit: 'hours',
    alternatesPerPrize: DEFAULT_ALTERNATES,
  })

  function loadResponse(rules: IResponseRules): void {
    state.responseWindow = rules.window
    if (rules.window !== 'after_live') {
      // «No hacer nada» keeps no time of its own: the other two options start from their defaults.
      state.duringMinutes =
        rules.window === 'during_live' ? rules.minutes : DEFAULT_RESPONSE_RULES.minutes
      state.afterAmount = DEFAULT_AFTER_AMOUNT
      state.afterUnit = 'hours'
      state.alternatesPerPrize = DEFAULT_ALTERNATES
      return
    }
    const { amount, unit } = splitAfterLiveMinutes(rules.minutes)
    state.duringMinutes = DEFAULT_RESPONSE_RULES.minutes
    state.afterAmount = amount
    state.afterUnit = unit
    state.alternatesPerPrize = rules.alternatesPerPrize || DEFAULT_ALTERNATES
  }

  /** The rules as they would be saved; `minutes` is NaN while the amount is not a number. */
  const RULES_BY_WINDOW: Record<ResponseWindow, () => IResponseRules> = {
    during_live: () => ({
      window: 'during_live',
      minutes: state.duringMinutes,
      alternatesPerPrize: 0,
    }),
    after_live: () => ({
      window: 'after_live',
      minutes: (state.afterAmount ?? Number.NaN) * MINUTES_PER[state.afterUnit],
      alternatesPerPrize: state.alternatesPerPrize,
    }),
    // No deadline: the minutes travel only because the server stores a number.
    manual: () => ({
      window: 'manual',
      minutes: DEFAULT_RESPONSE_RULES.minutes,
      alternatesPerPrize: 0,
    }),
  }
  const responseRules = computed<IResponseRules>(() => RULES_BY_WINDOW[state.responseWindow]())

  function responseError(): string | null {
    const { window, minutes } = responseRules.value
    const [min, max] = MINUTE_LIMITS[window]
    return Number.isInteger(minutes) && minutes >= min && minutes <= max
      ? null
      : RAFFLE_FORM_ERROR.RESPONSE_TIME
  }

  const snapshot = ref('')

  function load(detail: IRaffleDetail): void {
    state.name = detail.name
    state.scheduledAt = detail.scheduledAt.getTime()
    state.paidFrom = detail.paidFrom
    state.paidTo = detail.paidTo
    state.allEvents = detail.allEvents
    state.eventIds = [...detail.eventIds]
    state.includeGifted = detail.includeGifted
    state.ticketMode = detail.ticketMode
    state.prizes = detail.prizes.map((prize) => ({
      key: nextKey(),
      id: prize.id,
      name: prize.name,
      photoPreviewUrl: prize.photoUrl,
      uploading: false,
      uploadError: null,
    }))
    loadResponse(detail.response)
    snapshot.value = JSON.stringify(toRequest())
  }

  const namedPrizes = () => state.prizes.filter((prize) => prize.name.trim() !== '')

  const stepErrors: ComputedRef<Record<RaffleFormStep, string | null>> = computed(() => ({
    1: !state.name.trim()
      ? RAFFLE_FORM_ERROR.NAME
      : state.scheduledAt === null
        ? RAFFLE_FORM_ERROR.SCHEDULED_AT
        : null,
    2:
      !state.paidFrom || !state.paidTo || state.paidTo < state.paidFrom
        ? RAFFLE_FORM_ERROR.PERIOD
        : !state.allEvents && state.eventIds.length === 0
          ? RAFFLE_FORM_ERROR.EVENTS
          : null,
    3:
      namedPrizes().length === 0
        ? RAFFLE_FORM_ERROR.PRIZES
        : state.prizes.some((prize) => prize.uploading)
          ? RAFFLE_FORM_ERROR.UPLOADING
          : null,
    4: responseError(),
  }))

  function toRequest(): ISaveRaffleRequest {
    return {
      name: state.name.trim(),
      // The live is set to the minute: a typed or kept second never travels.
      scheduledAt:
        state.scheduledAt === null
          ? ''
          : new Date(Math.floor(state.scheduledAt / MINUTE_MS) * MINUTE_MS).toISOString(),
      paidFrom: state.paidFrom,
      paidTo: state.paidTo,
      allEvents: state.allEvents,
      eventIds: state.allEvents ? [] : [...state.eventIds],
      includeGifted: state.includeGifted,
      ticketMode: state.ticketMode,
      prizes: namedPrizes().map((prize) => {
        const out: ISaveRafflePrizeRequest = { name: prize.name.trim() }
        if (prize.id) out.id = prize.id
        if (prize.photoKey !== undefined) out.photoKey = prize.photoKey
        return out
      }),
      responseWindow: responseRules.value.window,
      responseMinutes: responseRules.value.minutes,
      alternatesPerPrize: responseRules.value.alternatesPerPrize,
    }
  }

  /**
   * What the preview asks for. With «Elegir eventos» and nothing chosen it still asks for every
   * event, so the list to choose from is there; the counts then read 0 (see `noEventChosen`).
   */
  const previewCriteria: ComputedRef<IPreviewRaffleRequest | null> = computed(() => {
    if (!state.paidFrom || !state.paidTo || state.paidTo < state.paidFrom) return null
    const chooseNone = !state.allEvents && state.eventIds.length === 0
    return {
      paidFrom: state.paidFrom,
      paidTo: state.paidTo,
      allEvents: state.allEvents || chooseNone,
      eventIds: state.allEvents || chooseNone ? [] : [...state.eventIds],
      includeGifted: state.includeGifted,
    }
  })

  const noEventChosen = computed(() => !state.allEvents && state.eventIds.length === 0)

  function addPrize(): void {
    state.prizes.push(emptyPrize())
  }

  function removePrize(key: string): void {
    state.prizes = state.prizes.filter((prize) => prize.key !== key)
  }

  /** Shows the picked photo at once and keeps the uploaded key; a failed upload puts back the old one. */
  async function uploadPrizePhoto(
    key: string,
    file: File,
    upload: (file: File) => Promise<{ key: string }>,
  ): Promise<void> {
    const prize = state.prizes.find((item) => item.key === key)
    if (!prize) return
    const before = { photoKey: prize.photoKey, photoPreviewUrl: prize.photoPreviewUrl }
    const localUrl = URL.createObjectURL(file)
    prize.uploading = true
    prize.uploadError = null
    prize.photoPreviewUrl = localUrl
    try {
      prize.photoKey = (await upload(file)).key
    } catch {
      URL.revokeObjectURL(localUrl)
      prize.photoKey = before.photoKey
      prize.photoPreviewUrl = before.photoPreviewUrl
      prize.uploadError = PRIZE_PHOTO_UPLOAD_ERROR
    } finally {
      prize.uploading = false
    }
  }

  function clearPrizePhoto(key: string): void {
    const prize = state.prizes.find((item) => item.key === key)
    if (!prize) return
    prize.photoKey = null
    prize.photoPreviewUrl = null
    prize.uploadError = null
  }

  const isDirty = computed(() => JSON.stringify(toRequest()) !== snapshot.value)

  if (initial) load(initial)
  else snapshot.value = JSON.stringify(toRequest())

  return {
    state,
    stepErrors,
    toRequest,
    addPrize,
    removePrize,
    uploadPrizePhoto,
    clearPrizePhoto,
    isDirty,
    load,
    previewCriteria,
    noEventChosen,
    responseRules,
  }
}

export type RaffleForm = ReturnType<typeof useRaffleForm>

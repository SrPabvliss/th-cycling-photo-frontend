import { isAxiosError } from 'axios'

import { LIVE_ERROR_COPY, LIVE_ERROR_FALLBACK } from '../constants/raffle-copy'

/** Answers after which the screen is behind the server: the live read is asked again. */
const REFETCH_KEYS = new Set(['raffle.result_pending', 'raffle.mode_mismatch'])

export function liveErrorKey(error: unknown): string | undefined {
  if (!isAxiosError(error)) return undefined
  return (error.response?.data as { error?: { messageKey?: string } } | undefined)?.error
    ?.messageKey
}

/** The line the Options panel shows for a failed live action, never a toast on the stage. */
export function liveErrorCopy(error: unknown): string {
  const key = liveErrorKey(error)
  return (key && LIVE_ERROR_COPY[key]) || LIVE_ERROR_FALLBACK
}

export function liveErrorNeedsRefetch(error: unknown): boolean {
  const key = liveErrorKey(error)
  return !!key && REFETCH_KEYS.has(key)
}

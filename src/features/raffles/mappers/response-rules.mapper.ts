import { DEFAULT_RESPONSE_RULES, type IResponseRules } from '../types/raffle-enums'

/** A server older than «Si no responde» sends no rules: the raffle answers like before. */
export function toResponseRules(api: IResponseRules | null | undefined): IResponseRules {
  return api ? { ...api } : { ...DEFAULT_RESPONSE_RULES }
}

/** An optional instant of the API: missing, null and empty all read as null. */
export function toOptionalDate(value: string | null | undefined): Date | null {
  return value ? new Date(value) : null
}

/** Server clock minus this device's clock, at the moment the answer arrived. */
export function clockOffsetMs(
  serverTime: string | Date | null | undefined,
  receivedAt: number,
): number {
  if (!serverTime) return 0
  const server = new Date(serverTime).getTime()
  return Number.isFinite(server) ? server - receivedAt : 0
}

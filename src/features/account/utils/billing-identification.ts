import type { BillingIdType } from '../types/responses/billing-account.response'

/** Where the document was issued: it decides which kinds of identification apply. */
export type BillingIdOrigin = 'ecuador' | 'foreign'

const ECUADOR_ISO_CODE = 'EC'

const ID_NUMBER_PATTERNS: Record<BillingIdType, RegExp> = {
  national_id: /^\d{10}$/,
  ruc: /^\d{13}$/,
  passport: /^[A-Z0-9]{1,20}$/,
  foreign_id: /^(?=.*[A-Z0-9])[A-Z0-9.-]{1,20}$/,
}

const ID_TYPES_BY_ORIGIN: Record<BillingIdOrigin, BillingIdType[]> = {
  ecuador: ['national_id', 'ruc'],
  foreign: ['passport', 'foreign_id'],
}

const DEFAULT_ID_TYPE_BY_ORIGIN: Record<BillingIdOrigin, BillingIdType> = {
  ecuador: 'national_id',
  foreign: 'foreign_id',
}

export function normalizeIdNumber(idType: BillingIdType, raw: string): string {
  if (idType === 'passport') return raw.replace(/[\s-]/g, '').toUpperCase()
  // A document of another country keeps its dots and hyphens: it goes as it is written on it.
  if (idType === 'foreign_id') return raw.replace(/\s/g, '').toUpperCase()
  return raw.trim()
}

export function isWellFormedIdNumber(idType: BillingIdType, value: string): boolean {
  return ID_NUMBER_PATTERNS[idType].test(value)
}

export function originOfIdType(idType: BillingIdType): BillingIdOrigin {
  return ID_TYPES_BY_ORIGIN.ecuador.includes(idType) ? 'ecuador' : 'foreign'
}

export function idTypesOfOrigin(origin: BillingIdOrigin): BillingIdType[] {
  return ID_TYPES_BY_ORIGIN[origin]
}

export function defaultIdTypeOfOrigin(origin: BillingIdOrigin): BillingIdType {
  return DEFAULT_ID_TYPE_BY_ORIGIN[origin]
}

/** The kind a new form starts on: an unknown country counts as Ecuador. */
export function defaultIdTypeOfCountry(isoCode: string | null | undefined): BillingIdType {
  const isForeign = !!isoCode && isoCode.toUpperCase() !== ECUADOR_ISO_CODE
  return defaultIdTypeOfOrigin(isForeign ? 'foreign' : 'ecuador')
}

/**
 * Feature flags the front reads. The backend evaluates them and sends every one as on or off; the
 * front never talks to the flag engine. A key is permanent: retire the flag and its code together.
 * Off is always what the screen did before the flag existed.
 */
export const FEATURE_FLAG_KEYS = [
  /** Home: the house ad band goes before the volume price band. */
  'landing-ad-before-pricing',
  /** Home: the volume price band uses its short title. */
  'landing-price-title-short',
  /** The 2026 recap exists for this person: "Mis fotos" gains its Recaps tab. */
  'recap-2026',
  /** Home: the entry banner to the 2026 recap, above the recent events. */
  'recap-2026-banner',
] as const

export type FeatureFlagKey = (typeof FEATURE_FLAG_KEYS)[number]

/** Flags as the API sends them: a key it leaves out is off. */
export type FeatureFlags = Partial<Record<FeatureFlagKey, boolean>>

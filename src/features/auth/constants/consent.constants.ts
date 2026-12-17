export const CONSENT_TYPE = {
  TERMS_PRIVACY: 'terms_privacy',
  GUARDIAN: 'guardian',
  ELECTRONIC_INVOICE: 'electronic_invoice',
  /** Optional: birthday and holiday greetings. Never required, never asked again on re-accept. */
  COMMUNITY_EMAILS: 'community_emails',
  /**
   * Optional: one permission to use the person's profile, races and photos for personalised
   * memories (the recap), raffles and prizes, and Titan TV's own analysis. Never offers or ads.
   */
  COMMUNITY_EXPERIENCE: 'community_experience',
} as const

export type ConsentType = (typeof CONSENT_TYPE)[keyof typeof CONSENT_TYPE]

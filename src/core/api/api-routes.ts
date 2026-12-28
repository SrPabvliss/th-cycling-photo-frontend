const USERS_BASE = '/users'
const PUBLIC_EVENTS_BASE = '/public/events'
const PREVIEW_PUBLIC_BASE = '/preview'
const AUTH_BASE = '/auth'
const EVENTS_BASE = '/events'
const PHOTOS_BASE = '/photos'
const PREVIEW_LINKS_BASE = '/preview-links'
const ORDERS_BASE = '/orders'
const DELIVERY_PUBLIC_BASE = '/delivery'
const NOTIFICATIONS_BASE = '/notifications'
const LOCATIONS_BASE = '/locations'
const COUNTRIES_BASE = '/countries'
const PHOTO_CATEGORIES_BASE = '/photo-categories'
const OPERATOR_BASE = '/operator'
const PRICING_BASE = '/pricing'
const FEATURE_FLAGS_BASE = '/feature-flags'
const PAYMENTS_BASE = '/payments'
const BUYERS_BASE = '/buyers'
const ORGANIZERS_BASE = '/organizers'
const CONTRACTS_BASE = '/contracts'
const TENANTS_BASE = '/tenants'
const RAFFLES_BASE = '/raffles'
const MAIL_BASE = '/mail'

export const API_ROUTES = {
  AUTH: {
    BASE: AUTH_BASE,
    LOGIN: `${AUTH_BASE}/login`,
    REFRESH: `${AUTH_BASE}/refresh`,
    LOGOUT: `${AUTH_BASE}/logout`,
    ME: `${AUTH_BASE}/me`,
    REGISTER: `${AUTH_BASE}/register`,
    FORGOT_PASSWORD: `${AUTH_BASE}/forgot-password`,
    RESET_PASSWORD: `${AUTH_BASE}/reset-password`,
    VALIDATE_RESET_TOKEN: `${AUTH_BASE}/reset-password/validate`,
    CONSENTS: `${AUTH_BASE}/consents`,
    CONSENTS_REVOKE: `${AUTH_BASE}/consents/revoke`,
    CHANGE_PASSWORD: `${AUTH_BASE}/change-password`,
    EMAIL_CHANGE: `${AUTH_BASE}/email-change`,
    EMAIL_VERIFICATION: {
      BASE: `${AUTH_BASE}/email-verification`,
      RESEND: `${AUTH_BASE}/email-verification/resend`,
      CONFIRM: `${AUTH_BASE}/email-verification/confirm`,
    },
    PROMPTS: {
      SNOOZE: (key: string) => `${AUTH_BASE}/prompts/${key}/snooze`,
    },
  },
  USER_PHONES: {
    BASE: '/users/me/phones',
    BY_ID: (phoneId: string) => `/users/me/phones/${phoneId}`,
    SET_PRIMARY: (phoneId: string) => `/users/me/phones/${phoneId}/primary`,
  },
  BILLING_ACCOUNTS: {
    BASE: '/users/me/billing-accounts',
    DEFAULT: (billingAccountId: string) => `/users/me/billing-accounts/${billingAccountId}/default`,
    BY_ID: (billingAccountId: string) => `/users/me/billing-accounts/${billingAccountId}`,
  },
  MY_RECAP: {
    BASE: (year: number) => `/recaps/${year}/me`,
    AVAILABILITY: (year: number) => `/recaps/${year}/me/availability`,
  },
  MY_PROFILE: {
    BASE: '/users/me',
    AVATAR_PRESIGNED_URL: '/users/me/avatar/presigned-url',
    AVATAR_CONFIRM: '/users/me/avatar/confirm',
  },
  EVENTS: {
    BASE: EVENTS_BASE,
    GET_ALL: EVENTS_BASE,
    GET_BY_ID: (slug: string) => `${EVENTS_BASE}/${slug}`,
    CREATE: EVENTS_BASE,
    UPDATE: (id: string) => `${EVENTS_BASE}/${id}`,
    DELETE: (id: string) => `${EVENTS_BASE}/${id}`,
    STATS: `${EVENTS_BASE}/stats`,
    CREATION_CONTEXT: `${EVENTS_BASE}/creation-context`,
    FEATURED: (id: string) => `${EVENTS_BASE}/${id}/featured`,
    FREEZE: (id: string) => `${EVENTS_BASE}/${id}/freeze`,
    ARCHIVE: (id: string) => `${EVENTS_BASE}/${id}/archive`,
    RESTORE: (id: string) => `${EVENTS_BASE}/${id}/restore`,
    PUBLISH: (id: string) => `${EVENTS_BASE}/${id}/publish`,
    UNPUBLISH: (id: string) => `${EVENTS_BASE}/${id}/unpublish`,
    PHOTO_QUOTA: (id: string) => `${EVENTS_BASE}/${id}/photo-quota`,
    REVIEW_QUEUE: (eventId: string) => `${EVENTS_BASE}/${eventId}/review-queue`,
    CONFIGURATION_PRESET: `${EVENTS_BASE}/configuration/preset`,
    CONFIGURATION: (id: string) => `${EVENTS_BASE}/${id}/configuration`,
    ASSETS: {
      GET_ALL: (id: string) => `${EVENTS_BASE}/${id}/assets`,
      PRESIGNED_URL: (id: string, assetType: string) =>
        `${EVENTS_BASE}/${id}/assets/${assetType}/presigned-url`,
      CONFIRM: (id: string, assetType: string) =>
        `${EVENTS_BASE}/${id}/assets/${assetType}/confirm`,
      DELETE: (id: string, assetType: string) => `${EVENTS_BASE}/${id}/assets/${assetType}`,
      FOCAL_POINT: (id: string, assetType: string) =>
        `${EVENTS_BASE}/${id}/assets/${assetType}/focal-point`,
    },
  },
  PHOTOS: {
    BASE: PHOTOS_BASE,
    BY_EVENT: (eventId: string) => `${EVENTS_BASE}/${eventId}/photos`,
    DETAIL: (id: string) => `${PHOTOS_BASE}/${id}`,
    DETAIL_BY_SLUG: (slug: string) => `${PHOTOS_BASE}/detail/${slug}`,
    VIEW: (slug: string) => `${PHOTOS_BASE}/view/${slug}`,
    SEARCH: `${PHOTOS_BASE}/search`,
    UPLOAD: (eventId: string) => `${EVENTS_BASE}/${eventId}/photos`,
    PRESIGNED_URL: (eventId: string) => `${EVENTS_BASE}/${eventId}/photos/presigned-url`,
    CONFIRM_BATCH: (eventId: string) => `${EVENTS_BASE}/${eventId}/photos/confirm-batch`,
    RECLASSIFY: (eventId: string) => `${EVENTS_BASE}/${eventId}/photos/reclassify`,
    CLASSIFICATION_FAILURES: (eventId: string) =>
      `${EVENTS_BASE}/${eventId}/photos/classification-failures`,
    RETOUCHED_PRESIGNED_URL: (id: string) => `${PHOTOS_BASE}/${id}/retouched/presigned-url`,
    RETOUCHED_CONFIRM: (id: string) => `${PHOTOS_BASE}/${id}/retouched/confirm`,
    DOWNLOAD: (id: string) => `${PHOTOS_BASE}/${id}/download`,
    BULK_CATEGORY: `${PHOTOS_BASE}/bulk-category`,
    PENDING_RETOUCH: `${PHOTOS_BASE}/pending-retouch`,
    PARTICIPANTS_BY_PHOTO: (photoId: string) => `${PHOTOS_BASE}/${photoId}/participants`,
    GALLERY_FACETS: (eventId: string) => `${EVENTS_BASE}/${eventId}/photos/facets`,
    DOWNLOAD_MANIFEST: (eventId: string) => `${EVENTS_BASE}/${eventId}/photos/download-manifest`,
    BIB_CORRECTIONS: (photoId: string, bibId: string) =>
      `${PHOTOS_BASE}/${photoId}/bibs/${bibId}/corrections`,
    COLOR_CORRECTIONS: (photoId: string, colorId: string) =>
      `${PHOTOS_BASE}/${photoId}/colors/${colorId}/corrections`,
    MARK_REVIEWED: (photoId: string) => `${PHOTOS_BASE}/${photoId}/reviewed`,
    SET_RETOUCH_FLAG: (photoId: string) => `${PHOTOS_BASE}/${photoId}/retouch-flag`,
    ADD_BIB: (photoId: string) => `${PHOTOS_BASE}/${photoId}/bibs`,
    ADD_COLOR: (photoId: string) => `${PHOTOS_BASE}/${photoId}/colors`,
    DELETE_BIB: (photoId: string, bibId: string) => `${PHOTOS_BASE}/${photoId}/bibs/${bibId}`,
    DELETE_COLOR: (photoId: string, colorId: string) =>
      `${PHOTOS_BASE}/${photoId}/colors/${colorId}`,
    DELETE: (id: string) => `${PHOTOS_BASE}/${id}`,
  },
  PHOTO_CATEGORIES: {
    GET_ALL: PHOTO_CATEGORIES_BASE,
    CREATE: PHOTO_CATEGORIES_BASE,
    BY_EVENT: (eventId: string) => `${EVENTS_BASE}/${eventId}/photo-categories`,
    ASSIGN: (eventId: string) => `${EVENTS_BASE}/${eventId}/photo-categories`,
    UNASSIGN: (eventId: string, categoryId: string) =>
      `${EVENTS_BASE}/${eventId}/photo-categories/${categoryId}`,
  },
  EVENT_TYPES: {
    GET_ALL: '/event-types',
  },
  PREVIEW_LINKS: {
    BASE: PREVIEW_LINKS_BASE,
    BY_EVENT: (eventId: string) => `${EVENTS_BASE}/${eventId}/preview-links`,
    CREATE: (eventId: string) => `${EVENTS_BASE}/${eventId}/preview-links`,
  },
  PUBLIC_EVENTS: {
    BASE: PUBLIC_EVENTS_BASE,
    GET_ALL: PUBLIC_EVENTS_BASE,
    FILTERS: `${PUBLIC_EVENTS_BASE}/filters`,
    GET_BY_SLUG: (slug: string) => `${PUBLIC_EVENTS_BASE}/${slug}`,
    PHOTOS: (slug: string) => `${PUBLIC_EVENTS_BASE}/${slug}/photos`,
  },
  PREVIEW_PUBLIC: {
    BASE: PREVIEW_PUBLIC_BASE,
    GET_BY_TOKEN: (token: string) => `${PREVIEW_PUBLIC_BASE}/${token}`,
    CREATE_ORDER: (token: string) => `${PREVIEW_PUBLIC_BASE}/${token}/orders`,
  },
  ORDERS: {
    BASE: ORDERS_BASE,
    GET_ALL: ORDERS_BASE,
    GET_BY_ID: (id: string) => `${ORDERS_BASE}/${id}`,
    STATS: `${ORDERS_BASE}/stats`,
    NOTIFY_PAYMENT_INFO: (id: string) => `${ORDERS_BASE}/${id}/notify-payment-info`,
    CONTACT_PHONE: (id: string) => `${ORDERS_BASE}/${id}/contact-phone`,
    CONFIRM_PAYMENT: (id: string) => `${ORDERS_BASE}/${id}/confirm-payment`,
    GIFT: (id: string) => `${ORDERS_BASE}/${id}/gift`,
    CONVERT_TO_SALE: (id: string) => `${ORDERS_BASE}/${id}/convert-to-sale`,
    CONVERT_TO_GIFT: (id: string) => `${ORDERS_BASE}/${id}/convert-to-gift`,
    CANCEL: (id: string) => `${ORDERS_BASE}/${id}/cancel`,
    SEND_DELIVERY: (id: string) => `${ORDERS_BASE}/${id}/send-delivery`,
    REGENERATE_DELIVERY: (id: string) => `${ORDERS_BASE}/${id}/regenerate-delivery`,
    PAYMENT_METHOD: `${ORDERS_BASE}/payment-method`,
    TAX_DOCUMENT_FILES: (id: string, taxDocumentId: string) =>
      `${ORDERS_BASE}/${id}/tax-documents/${taxDocumentId}/files`,
    TAX_DOCUMENT_RESENDS: (id: string, taxDocumentId: string) =>
      `${ORDERS_BASE}/${id}/tax-documents/${taxDocumentId}/resends`,
    ANNULMENT_RETRIES: (id: string) => `${ORDERS_BASE}/${id}/invoice/annulment-retries`,
    BILLING: (id: string) => `${ORDERS_BASE}/${id}/billing`,
  },
  MY_ORDERS: {
    BASE: `${ORDERS_BASE}/me`,
    GET_BY_ID: (id: string) => `${ORDERS_BASE}/me/${id}`,
    DOWNLOADS: (id: string) => `${ORDERS_BASE}/me/${id}/downloads`,
    CANCEL: (id: string) => `${ORDERS_BASE}/me/${id}/cancel`,
    TAX_DOCUMENT_FILES: (id: string, taxDocumentId: string) =>
      `${ORDERS_BASE}/me/${id}/tax-documents/${taxDocumentId}/files`,
    BILLING: (id: string) => `${ORDERS_BASE}/me/${id}/billing`,
  },
  BUYERS: {
    BASE: BUYERS_BASE,
    GET_ALL: BUYERS_BASE,
    STATS: `${BUYERS_BASE}/stats`,
    GET_BY_ID: (id: string) => `${BUYERS_BASE}/${id}`,
  },
  ORGANIZERS: {
    BASE: ORGANIZERS_BASE,
    GET_ALL: ORGANIZERS_BASE,
    STATS: `${ORGANIZERS_BASE}/stats`,
    GET_BY_ID: (id: string) => `${ORGANIZERS_BASE}/${id}`,
    EVENTS: (id: string) => `${ORGANIZERS_BASE}/${id}/events`,
  },
  CONTRACTS: {
    BASE: CONTRACTS_BASE,
    ISSUE: CONTRACTS_BASE,
    BY_TOKEN: (token: string) => `${CONTRACTS_BASE}/token/${token}`,
    ACCEPT: (token: string) => `${CONTRACTS_BASE}/token/${token}/accept`,
    RESEND: (id: string) => `${CONTRACTS_BASE}/${id}/resend`,
    REVOKE: (id: string) => `${CONTRACTS_BASE}/${id}/revoke`,
    MINE: `${CONTRACTS_BASE}/mine`,
  },
  RAFFLES: {
    BASE: RAFFLES_BASE,
    LIST: RAFFLES_BASE,
    PREVIEW: `${RAFFLES_BASE}/preview`,
    PRIZE_PHOTO_URL: `${RAFFLES_BASE}/prize-photos/presigned-url`,
    BY_ID: (id: string) => `${RAFFLES_BASE}/${id}`,
    PARTICIPANTS: (id: string) => `${RAFFLES_BASE}/${id}/participants`,
    LIVE: (id: string) => `${RAFFLES_BASE}/${id}/live`,
    STAGE: (id: string) => `${RAFFLES_BASE}/${id}/stage`,
    ROUNDS: (id: string) => `${RAFFLES_BASE}/${id}/rounds`,
    VOID_ROUND: (id: string, roundId: string) => `${RAFFLES_BASE}/${id}/rounds/${roundId}/void`,
    RESPOND_ROUND: (id: string, roundId: string) =>
      `${RAFFLES_BASE}/${id}/rounds/${roundId}/respond`,
    RELEASE_ROUND: (id: string, roundId: string) =>
      `${RAFFLES_BASE}/${id}/rounds/${roundId}/release`,
    HEARTBEAT: (id: string) => `${RAFFLES_BASE}/${id}/remote/heartbeat`,
    WINNERS: (id: string) => `${RAFFLES_BASE}/${id}/winners`,
    PRIZE_STATUS: (id: string, prizeId: string) => `${RAFFLES_BASE}/${id}/prizes/${prizeId}/status`,
    PRIZE_NOTES: (id: string, prizeId: string) => `${RAFFLES_BASE}/${id}/prizes/${prizeId}/notes`,
    CLOSE: (id: string) => `${RAFFLES_BASE}/${id}/close`,
    RECORD: (id: string) => `${RAFFLES_BASE}/${id}/record`,
  },
  TENANTS: {
    BASE: TENANTS_BASE,
    PHOTO_QUOTA_DEFAULT: (id: string) => `${TENANTS_BASE}/${id}/photo-quota-default`,
  },
  CART: {
    GET: '/cart',
    ADD_ITEM: '/cart/items',
    REMOVE_ITEM: (photoId: string) => `/cart/items/${photoId}`,
    MERGE: '/cart/merge',
    CHECKOUT: '/cart/checkout',
    REMOVAL_NOTICES: '/cart/removal-notices',
    REMOVAL_NOTICES_SEEN: '/cart/removal-notices/seen',
  },
  MAIL: {
    BASE: MAIL_BASE,
    /** Public: the token of the email is the only credential. */
    UNSUBSCRIBE: `${MAIL_BASE}/unsubscribe`,
  },
  DELIVERY_PUBLIC: {
    BASE: DELIVERY_PUBLIC_BASE,
    GET_BY_TOKEN: (token: string) => `${DELIVERY_PUBLIC_BASE}/${token}`,
  },
  NOTIFICATIONS: {
    BASE: NOTIFICATIONS_BASE,
    GET_ALL: NOTIFICATIONS_BASE,
    UNREAD_COUNT: `${NOTIFICATIONS_BASE}/unread-count`,
    MARK_AS_READ: (id: string) => `${NOTIFICATIONS_BASE}/${id}/read`,
    MARK_ALL_READ: `${NOTIFICATIONS_BASE}/read-all`,
  },
  LOCATIONS: {
    BASE: LOCATIONS_BASE,
    PROVINCES: `${LOCATIONS_BASE}/provinces`,
    CANTONS_BY_PROVINCE: (provinceId: number) =>
      `${LOCATIONS_BASE}/provinces/${provinceId}/cantons`,
  },
  COUNTRIES: {
    GET_ALL: COUNTRIES_BASE,
    PROVINCES: (countryId: number) => `${COUNTRIES_BASE}/${countryId}/provinces`,
  },
  USERS: {
    BASE: USERS_BASE,
    GET_ALL: USERS_BASE,
  },
  OPERATOR: {
    BASE: OPERATOR_BASE,
    DASHBOARD_SUMMARY: `${OPERATOR_BASE}/dashboard/summary`,
    DASHBOARD_EVENTS_ACTIVE: `${OPERATOR_BASE}/dashboard/events/active`,
    DASHBOARD_EVENTS_COMPLETED: `${OPERATOR_BASE}/dashboard/events/completed`,
    DASHBOARD_RECENT_ACTIVITY: `${OPERATOR_BASE}/dashboard/recent-activity`,
    DASHBOARD_REVIEW_QUEUE: `${OPERATOR_BASE}/dashboard/review-queue`,
    RETOUCH_QUEUE: (eventId: string) => `${OPERATOR_BASE}/events/${eventId}/retouch-queue`,
    RETOUCH_ORDERS: `${OPERATOR_BASE}/retouch/orders`,
    RETOUCH_EVENTS: `${OPERATOR_BASE}/retouch/events`,
    RETOUCH_ORDER_DETAIL: (orderId: string) => `${OPERATOR_BASE}/retouch/orders/${orderId}`,
  },
  PRICING: {
    BASE: PRICING_BASE,
    TIERS: `${PRICING_BASE}/tiers`,
  },
  FEATURE_FLAGS: {
    BASE: FEATURE_FLAGS_BASE,
  },
  PAYMENTS: {
    BASE: PAYMENTS_BASE,
    CREATE_INTENT: `${PAYMENTS_BASE}/intent`,
    CONFIRM: `${PAYMENTS_BASE}/confirm`,
    TRANSACTION: (clientTransactionId: string) =>
      `${PAYMENTS_BASE}/transactions/${clientTransactionId}`,
    EVENT_OPTIONS: (eventId: string) => `${PAYMENTS_BASE}/events/${eventId}/options`,
  },
  TENANT_PROFILE: {
    BASE: '/tenants/me/profile',
    PAYOUT_METHODS: '/tenants/me/payout-methods',
    PAYOUT_METHOD: (id: string) => `/tenants/me/payout-methods/${id}`,
    PAYOUT_METHOD_SORT_ORDER: (id: string) => `/tenants/me/payout-methods/${id}/sort-order`,
    VERIFY_RECEIVER: '/tenants/me/payout-methods/verify-receiver',
    WATERMARK_PRESIGNED_URL: '/tenants/me/watermark/presigned-url',
    WATERMARK_CONFIRM: '/tenants/me/watermark/confirm',
    CONTACT_REQUESTS: '/tenants/me/contact-requests',
  },
} as const

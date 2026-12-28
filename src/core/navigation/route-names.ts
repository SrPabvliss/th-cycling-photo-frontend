export const ROUTE_NAMES = {
  // Auth
  AUTH_LOGIN: 'auth-login',
  AUTH_REGISTER: 'auth-register',
  AUTH_FORGOT_PASSWORD: 'auth-forgot-password',
  AUTH_RESET_PASSWORD: 'auth-reset-password',

  // Account
  ACCOUNT_PROFILE: 'account-profile',
  ACCOUNT_VERIFY_EMAIL: 'account-verify-email',
  ACCOUNT_ORDERS: 'account-orders',
  ACCOUNT_ORDER_DETAIL: 'account-order-detail',
  ACCOUNT_EMAIL_UNSUBSCRIBE: 'account-email-unsubscribe',

  // Buyers
  BUYERS_LIST: 'buyers-list',
  BUYERS_DETAIL: 'buyers-detail',

  // Cart
  CART_CHECKOUT: 'cart-checkout',
  CART_PAYMENT_METHOD: 'cart-payment-method',
  CART_ORDER_RECEIVED: 'cart-order-received',

  // Client gallery
  CLIENT_GALLERY: 'client-gallery',

  // Contracts
  CONTRACT_ACCEPT: 'contract-accept',

  // Delivery
  DELIVERY: 'delivery',

  // Events
  EVENTS_LIST: 'events-list',
  EVENTS_CREATE: 'events-create',
  EVENTS_DETAIL: 'events-detail',
  EVENTS_EDIT: 'events-edit',
  EVENTS_CONFIGURATION_EDIT: 'events-configuration-edit',

  // Landing
  LANDING: 'landing',

  // Legal
  LEGAL_PRIVACY: 'legal-privacy',
  LEGAL_TERMS: 'legal-terms',
  LEGAL_TENANT_TERMS: 'legal-tenant-terms',
  BRANDS_PAGE: 'brands-page',
  ORGANIZERS_PAGE: 'organizers-page',

  // Orders
  ORDERS_LIST: 'orders-list',

  // Organizers
  ORGANIZERS_LIST: 'organizers-list',
  ORGANIZERS_DETAIL: 'organizers-detail',

  // Payments
  PAYMENT_RETURN: 'payment-return',
  PAYMENT_CONFIRMED: 'payment-confirmed',
  PAYMENT_BOX: 'payment-box',

  // Raffles
  RAFFLES_LIST: 'raffles-list',
  RAFFLES_CREATE: 'raffles-create',
  RAFFLES_DETAIL: 'raffles-detail',
  RAFFLES_EDIT: 'raffles-edit',
  RAFFLES_WINNERS: 'raffles-winners',
  RAFFLES_CLOSE: 'raffles-close',
  RAFFLES_RECORD: 'raffles-record',
  RAFFLES_LIVE: 'raffles-live',
  RAFFLES_CONTROL: 'raffles-control',

  // Recap: full screen, nothing of the app shows over it
  RECAP: 'recap',

  // Photos
  PHOTOS_GALLERY: 'photos-gallery',
  PHOTOS_UPLOAD: 'photos-upload',
  PHOTOS_DETAIL: 'photos-detail',

  // Preview links
  PREVIEW_LINKS_LIST: 'preview-links-list',
  PREVIEW_LINKS_CREATE: 'preview-links-create',

  // Public gallery
  PUBLIC_GALLERY_EVENT_LIST: 'public-event-list',
  PUBLIC_GALLERY_EVENT_GALLERY: 'public-event-gallery',

  // Retouch
  RETOUCH_OPERATOR_QUEUE: 'operator-retouch-queue',
  RETOUCH_OPERATOR_WORKSPACE: 'operator-retouch-workspace',
  RETOUCH_EVENT_QUEUE: 'operator-event-retouch-queue',
  RETOUCH_EVENT_WORKSPACE: 'operator-event-retouch-workspace',

  // Review
  REVIEW_WORKSPACE: 'review-workspace',
  REVIEW_SINGLE_PHOTO: 'review-single-photo',

  // Tenant profile
  BUSINESS_PROFILE: 'business-profile',
} as const

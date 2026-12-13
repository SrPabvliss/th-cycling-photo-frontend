import { API_ROUTES } from '@/core/api/api-routes'

export const CART_QUERY_KEYS = {
  cart: () => [API_ROUTES.CART.GET] as const,
  // A child of the cart key: whatever refreshes the cart refreshes its notices too.
  removalNotices: () => [API_ROUTES.CART.GET, 'removal-notices'] as const,
} as const

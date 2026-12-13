import { API_ROUTES } from '@/core/api/api-routes'

/**
 * Both answers belong to one person, so the person is part of the key: a session that ends without
 * a full sign-out (an expired one) leaves the cache behind, and whoever signs in next on the same
 * tab must never be handed the previous person's recap.
 */
export const RECAP_QUERY_KEYS = {
  mine: (year: number, userId: string | undefined) =>
    [API_ROUTES.MY_RECAP.BASE(year), userId ?? null] as const,
  availability: (year: number, userId: string | undefined) =>
    [API_ROUTES.MY_RECAP.AVAILABILITY(year), userId ?? null] as const,
} as const

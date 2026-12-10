import { useQuery } from '@tanstack/vue-query'
import { computed, type ComputedRef } from 'vue'

import { API_ROUTES } from '@/core/api/api-routes'
import { useSessionStore } from '@/core/auth/stores/session.store'
import { httpClient } from '@/core/http/axios-client'
import type { FeatureFlagKey, FeatureFlags } from './feature-flags'

export const VISITOR_FEATURE_FLAGS_QUERY_KEY = [API_ROUTES.FEATURE_FLAGS.BASE, 'visitor'] as const

const FIVE_MINUTES = 5 * 60_000

/**
 * Whether a feature flag is on for whoever is looking. A signed-in person carries their flags in
 * the session (GET /auth/me); a visitor asks for the ones that apply without a session. While the
 * answer is on its way, or if it never comes, the flag is off.
 */
export function useFeatureFlag(key: FeatureFlagKey): ComputedRef<boolean> {
  const sessionStore = useSessionStore()

  const visitorFlags = useQuery({
    queryKey: VISITOR_FEATURE_FLAGS_QUERY_KEY,
    queryFn: async (): Promise<FeatureFlags> => {
      const response = await httpClient.get<FeatureFlags>(API_ROUTES.FEATURE_FLAGS.BASE, {
        silent: true,
      })
      return { ...response.data }
    },
    enabled: () => !sessionStore.isAuthenticated,
    staleTime: FIVE_MINUTES,
  })

  return computed(() => {
    const flags = sessionStore.isAuthenticated
      ? sessionStore.currentUser?.featureFlags
      : visitorFlags.data.value
    return flags?.[key] === true
  })
}

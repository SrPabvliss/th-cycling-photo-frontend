import { storeToRefs } from 'pinia'
import { computed, type ComputedRef } from 'vue'

import { useSessionStore } from '@/core/auth/stores/session.store'
import { type FeatureFlagKey, useFeatureFlag } from '@/core/feature-flags'
import { RECAP_YEAR } from '../recap-destination'
import { useMyRecapAvailabilityQuery } from './queries/use-my-recap-availability'

/**
 * Whether an entry to the recap is shown. Its feature flag has to be on, and a signed-in person
 * needs a recap of their own: without one there is nothing behind the entry. A visitor sees an
 * entry that is open to visitors (the home banner, which asks them to sign in). While the answer
 * is on its way, or if it never comes, nothing is shown.
 */
export function useRecapEntry(
  flag: FeatureFlagKey,
  options: { forVisitors?: boolean } = {},
): ComputedRef<boolean> {
  const isOn = useFeatureFlag(flag)
  const { isAuthenticated } = storeToRefs(useSessionStore())
  const availability = useMyRecapAvailabilityQuery(
    RECAP_YEAR,
    () => isOn.value && isAuthenticated.value,
  )

  return computed(() => {
    if (!isOn.value) return false
    if (!isAuthenticated.value) return options.forVisitors === true
    return availability.data.value === true
  })
}

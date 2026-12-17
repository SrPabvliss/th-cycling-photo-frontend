import { computed } from 'vue'

import { useCountriesQuery } from '@/features/locations/composables/queries/use-countries'
import { findCountryIsoCode } from '@/shared/utils/location.utils'
import { useMyProfileQuery } from './queries/use-my-profile'

/** ISO code of the country in the buyer's profile. Null while it loads, or when there is none. */
export function useProfileCountryIso() {
  const { data: profile } = useMyProfileQuery()
  const { data: countries } = useCountriesQuery({ silent: true })

  return computed(() => findCountryIsoCode(countries.value, profile.value?.countryId ?? null))
}

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

import { useProfileCountryIso } from './use-profile-country-iso'

const profile = ref<{ countryId: number | null } | undefined>(undefined)
const countries = ref<{ id: number; isoCode: string }[] | undefined>(undefined)
const askedWith = vi.fn()

vi.mock('./queries/use-my-profile', () => ({
  useMyProfileQuery: () => ({ data: profile }),
}))
vi.mock('@/features/locations/composables/queries/use-countries', () => ({
  useCountriesQuery: (options: unknown) => (askedWith(options), { data: countries }),
}))

const COUNTRIES = [
  { id: 1, isoCode: 'EC' },
  { id: 2, isoCode: 'CO' },
]

describe('useProfileCountryIso', () => {
  beforeEach(() => {
    profile.value = undefined
    countries.value = undefined
    askedWith.mockReset()
  })

  it('knows no country until both the profile and the list of countries are there', () => {
    const iso = useProfileCountryIso()
    expect(iso.value).toBeNull()

    profile.value = { countryId: 2 }
    expect(iso.value).toBeNull()

    countries.value = COUNTRIES
    expect(iso.value).toBe('CO')
  })

  it('knows no country for a profile without one', () => {
    profile.value = { countryId: null }
    countries.value = COUNTRIES

    expect(useProfileCountryIso().value).toBeNull()
  })

  it('reads the countries without a toast: the form works without them', () => {
    useProfileCountryIso()

    expect(askedWith).toHaveBeenCalledWith({ silent: true })
  })
})

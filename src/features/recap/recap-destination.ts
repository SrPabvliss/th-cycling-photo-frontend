import { ROUTE_PATHS } from '@/core/navigation/route-paths'

/** Tab of "Mis fotos" that holds the recaps, as its query says it. */
export const RECAPS_TAB = 'recaps'

/** Where the recaps of a signed-in person live: their own tab in "Mis fotos". */
export const MY_RECAPS_LOCATION = {
  path: `${ROUTE_PATHS.ACCOUNT}${ROUTE_PATHS.ORDERS}`,
  query: { tab: RECAPS_TAB },
} as const

/** A visitor signs in first and lands on their recaps. */
export const SIGN_IN_FOR_RECAP_LOCATION = {
  path: ROUTE_PATHS.LOGIN,
  query: { redirect: `${MY_RECAPS_LOCATION.path}?tab=${RECAPS_TAB}` },
} as const

/** The recap itself: its own address, full screen, outside every layout. */
export const RECAP_2026_PATH = '/recap/2026'

/** Titan TV year of the recap this build opens. */
export const RECAP_YEAR = 2026

/**
 * The player: one static page, the same for everyone, shipped with the app in `public/`. It holds
 * nobody's data; `RecapFrame` hands it the person's recap. It is generated, never edited by hand
 * (`recap reproductor` in the recap generator).
 */
export const RECAP_PLAYER_URL = '/recap-player/2026/index.html'

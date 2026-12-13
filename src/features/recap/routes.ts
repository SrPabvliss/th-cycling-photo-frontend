import type { RouteRecordRaw } from 'vue-router'

import { ROUTE_NAMES } from '@/core/navigation/route-names'

import { RECAP_2026_PATH } from './recap-destination'

/** The recap at its own address, outside every layout: it takes the whole screen. */
export const recapRoutes: RouteRecordRaw[] = [
  {
    path: RECAP_2026_PATH,
    name: ROUTE_NAMES.RECAP,
    component: () => import('./presentation/views/RecapView.vue'),
    meta: { requiresAuth: true },
  },
]

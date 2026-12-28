import type { RouteRecordRaw } from 'vue-router'

import { PERMISSIONS } from '@/core/auth/permissions'
import { ROUTE_NAMES } from '@/core/navigation/route-names'
import { ROUTE_PATHS, segmentOf } from '@/core/navigation/route-paths'

export const RAFFLES_PATH = ROUTE_PATHS.RAFFLES

export const RAFFLE_ROUTE_NAMES = {
  LIST: ROUTE_NAMES.RAFFLES_LIST,
  CREATE: ROUTE_NAMES.RAFFLES_CREATE,
  DETAIL: ROUTE_NAMES.RAFFLES_DETAIL,
  EDIT: ROUTE_NAMES.RAFFLES_EDIT,
  WINNERS: ROUTE_NAMES.RAFFLES_WINNERS,
  CLOSE: ROUTE_NAMES.RAFFLES_CLOSE,
  RECORD: ROUTE_NAMES.RAFFLES_RECORD,
  LIVE: ROUTE_NAMES.RAFFLES_LIVE,
  CONTROL: ROUTE_NAMES.RAFFLES_CONTROL,
} as const

export type RaffleEditSection = 'datos' | 'participan' | 'premios' | 'respuesta'

export const RAFFLE_EDIT_SECTIONS: RaffleEditSection[] = [
  'datos',
  'participan',
  'premios',
  'respuesta',
]

/** Paths of the raffle screens, also of the ones the live and follow-up tickets add. */
export const RAFFLE_PATHS = {
  list: () => RAFFLES_PATH,
  create: () => `${RAFFLES_PATH}/new`,
  detail: (id: string) => `${RAFFLES_PATH}/${id}`,
  edit: (id: string, section: RaffleEditSection = 'datos') =>
    `${RAFFLES_PATH}/${id}/edit/${section}`,
  winners: (id: string) => `${RAFFLES_PATH}/${id}/winners`,
  close: (id: string) => `${RAFFLES_PATH}/${id}/close`,
  record: (id: string) => `${RAFFLES_PATH}/${id}/record`,
  live: (id: string) => `${RAFFLES_PATH}/${id}/live`,
  control: (id: string) => `${RAFFLES_PATH}/${id}/control`,
} as const

const BASE = segmentOf(RAFFLES_PATH)
const READ = { requiresAuth: true, permissions: [PERMISSIONS.RAFFLE_READ], title: 'Sorteos' }
const MANAGE = { requiresAuth: true, permissions: [PERMISSIONS.RAFFLE_MANAGE], title: 'Sorteos' }

/** Admin screens: children of `AppLayout`, each one wrapped in `RaffleArea`. */
export const raffleRoutes: RouteRecordRaw[] = [
  {
    path: BASE,
    name: RAFFLE_ROUTE_NAMES.LIST,
    component: () => import('./presentation/views/RafflesListView.vue'),
    meta: READ,
  },
  {
    path: `${BASE}/new`,
    name: RAFFLE_ROUTE_NAMES.CREATE,
    component: () => import('./presentation/views/RaffleCreateView.vue'),
    meta: MANAGE,
  },
  {
    path: `${BASE}/:id`,
    name: RAFFLE_ROUTE_NAMES.DETAIL,
    component: () => import('./presentation/views/RaffleDetailView.vue'),
    meta: READ,
  },
  {
    path: `${BASE}/:id/edit/:section(datos|participan|premios|respuesta)`,
    name: RAFFLE_ROUTE_NAMES.EDIT,
    component: () => import('./presentation/views/RaffleEditView.vue'),
    meta: MANAGE,
  },
  {
    path: `${BASE}/:id/winners`,
    name: RAFFLE_ROUTE_NAMES.WINNERS,
    component: () => import('./presentation/views/RaffleWinnersView.vue'),
    meta: READ,
  },
  {
    path: `${BASE}/:id/close`,
    name: RAFFLE_ROUTE_NAMES.CLOSE,
    component: () => import('./presentation/views/RaffleCloseView.vue'),
    meta: MANAGE,
  },
  {
    path: `${BASE}/:id/record`,
    name: RAFFLE_ROUTE_NAMES.RECORD,
    component: () => import('./presentation/views/RaffleRecordView.vue'),
    meta: READ,
  },
]

/** Full-screen screens, outside every layout like the recap: the live show and its remote control. */
export const raffleFullscreenRoutes: RouteRecordRaw[] = [
  {
    path: `${RAFFLES_PATH}/:id/live`,
    name: RAFFLE_ROUTE_NAMES.LIVE,
    component: () => import('./presentation/views/RaffleLiveView.vue'),
    meta: MANAGE,
  },
  {
    path: `${RAFFLES_PATH}/:id/control`,
    name: RAFFLE_ROUTE_NAMES.CONTROL,
    component: () => import('./presentation/views/RaffleControlView.vue'),
    meta: MANAGE,
  },
]

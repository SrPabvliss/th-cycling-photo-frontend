<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NButton } from 'naive-ui'

import { PERMISSIONS } from '@/core/auth/permissions'
import { usePermissions } from '@/core/auth/use-permissions'
import { LoadBoundary, TtSkeleton } from '@/shared/components/loading'

import { useRaffleDetailQuery } from '../../composables/queries/use-raffle-detail'
import { useRaffleWinnersQuery } from '../../composables/queries/use-raffle-winners'
import { useServerClock } from '../../composables/use-server-clock'
import { RAFFLE_PATHS } from '../../routes'
import type {
  IRaffleWinner,
  IRaffleWinnerPerson,
} from '../../types/responses/raffle-winners.response'
import { winnersHeadline } from '../../utils/winner-response.utils'
import RaffleArea from '../components/RaffleArea/RaffleArea.vue'
import WinnerCard from '../components/WinnerCard/WinnerCard.vue'
import WinnerRow from '../components/WinnerRow/WinnerRow.vue'

// Pantalla 6 · Ganadores: list of prizes with their winner, and the ficha of the chosen one with
// contact and follow-up. The only screen, with Participantes, that shows email and phone.
const route = useRoute()
const router = useRouter()
const { has } = usePermissions()
const canManage = computed(() => has(PERMISSIONS.RAFFLE_MANAGE))

const id = computed(() => String(route.params.id ?? ''))
const detailQuery = useRaffleDetailQuery(id)
const { data: read, status, error, isFetching, refetch } = useRaffleWinnersQuery(id)
const rows = computed(() => read.value?.rows)

/** «quedan N h» counts with the server's time; a minute is fine enough here. */
const CLOCK_MS = 30_000
const clock = useServerClock(
  computed(() => read.value?.clockOffsetMs ?? 0),
  CLOCK_MS,
)
const headline = computed(() => (won.value.length ? winnersHeadline(rows.value ?? []) : ''))

const raffleName = computed(() => detailQuery.data.value?.name ?? '')
const closed = computed(() => detailQuery.data.value?.status === 'closed')

type WonRow = IRaffleWinner & { winner: IRaffleWinnerPerson }
const won = computed(() => (rows.value ?? []).filter((r): r is WonRow => !!r.winner))

const selectedId = ref<string | null>(null)
/** On a phone the ficha replaces the list until «Todos los ganadores». */
const open = ref(false)

watch(
  won,
  (list) => {
    if (!list.some((r) => r.prize.id === selectedId.value))
      selectedId.value = list[0]?.prize.id ?? null
  },
  { immediate: true },
)

const selected = computed(() => won.value.find((r) => r.prize.id === selectedId.value) ?? null)

function pick(prizeId: string) {
  selectedId.value = prizeId
  open.value = true
  window.scrollTo({ top: 0 })
}
</script>

<template>
  <RaffleArea>
    <div class="raffle-page">
      <header class="raffle-winners__header">
        <RouterLink :to="RAFFLE_PATHS.detail(id)" class="raffle-back">{{
          raffleName ? `‹ ${raffleName}` : '‹ Sorteo'
        }}</RouterLink>
        <div class="raffle-winners__title-row">
          <div class="raffle-winners__titles">
            <h1 class="raffle-winners__title">Ganadores</h1>
            <p v-if="headline" class="raffle-winners__headline">{{ headline }}</p>
          </div>
          <div
            v-if="canManage && detailQuery.data.value && !closed"
            class="raffle-winners__actions"
          >
            <NButton @click="router.push(RAFFLE_PATHS.live(id))">Volver al directo</NButton>
            <NButton @click="router.push(RAFFLE_PATHS.close(id))">Cerrar el sorteo</NButton>
          </div>
        </div>
      </header>

      <LoadBoundary
        :status="status"
        :error="error"
        :refreshing="isFetching"
        stacked
        what="los ganadores"
        @retry="refetch()"
      >
        <template #skeleton>
          <div class="raffle-winners__skeleton">
            <TtSkeleton height="84px" radius="l" />
            <TtSkeleton height="84px" radius="l" />
            <TtSkeleton height="84px" radius="l" />
          </div>
        </template>

        <div v-if="rows" class="raffle-winners__layout" :data-open="open && !!selected">
          <div class="raffle-card raffle-winners__list">
            <WinnerRow
              v-for="row in rows"
              :key="row.prize.id"
              :row="row"
              :selected="row.prize.id === selectedId"
              :now-ms="clock.now.value"
              @pick="pick(row.prize.id)"
            />
            <p class="raffle-winners__hint">
              <template v-if="won.length">
                Toca un ganador para ver su ficha. Su correo y teléfono solo se ven aquí, nunca en
                la pantalla del directo.
              </template>
              <template v-else>Todavía no hay ganadores en vivo.</template>
            </p>
          </div>
          <WinnerCard
            v-if="selected"
            class="raffle-winners__card"
            :raffle-id="id"
            :raffle-name="raffleName"
            :row="selected"
            :can-manage="canManage"
            :now-ms="clock.now.value"
            @back="open = false"
          />
        </div>
      </LoadBoundary>
    </div>
  </RaffleArea>
</template>

<style scoped src="../styles/raffle-page.css" />
<style scoped src="./raffle-winners-view.css" />

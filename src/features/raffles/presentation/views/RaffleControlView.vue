<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useWakeLock } from '@vueuse/core'

import { useRemoteHeartbeat } from '../../composables/mutations/use-remote-heartbeat'
import { useRaffleDetailQuery } from '../../composables/queries/use-raffle-detail'
import { useLiveDirector } from '../../composables/use-live-director'
import { RAFFLE_PATHS } from '../../routes'
import type { RoundKind } from '../../types/raffle-enums'
import { shortName } from '../../utils/raffle-format.utils'
import LiveOptionsPanel from '../components/LiveOptionsPanel/LiveOptionsPanel.vue'

// «Control del sorteo»: the Options panel with Girar inside, on a second device (the phone), while
// the screen of the show stays clean. Pairing is opening this page with the same account: no code.
const route = useRoute()
const raffleId = computed(() => String(route.params.id ?? ''))

const director = useLiveDirector(raffleId, { controlledRemotely: ref(false), role: 'control' })
const { live, phase, shownRound, selectedPrize, query } = director
const detail = useRaffleDetailQuery(raffleId)
const ticketMode = computed(() => detail.data.value?.ticketMode ?? null)

const beating = computed(() => !!live.value && !live.value.closed)
const heartbeat = useRemoteHeartbeat(raffleId, beating)

const wakeLock = useWakeLock()
if (wakeLock.isSupported.value) void wakeLock.request('screen').catch(() => undefined)
onBeforeUnmount(() => {
  void wakeLock.release()
})

const state = computed<'loading' | 'failed' | 'closed' | 'ready'>(() => {
  if (live.value) return live.value.closed ? 'closed' : 'ready'
  return query.isError.value ? 'failed' : 'loading'
})

const connected = computed(() => !query.isError.value && heartbeat.ok.value !== false)

const SCREEN_NOW: Record<RoundKind, (who: string) => string> = {
  prize: (who) => `Muestra a quien ganó: ${who}`,
  alternate: (who) => `Muestra al suplente: ${who}`,
  elimination: (who) => `Muestra el ticket que sale: ${who}`,
}

/** What the public screen is showing right now, so whoever drives does not need to look at it. */
const screenNow = computed(() => {
  if (phase.value === 'spinning' || phase.value === 'suspense') return 'La ruleta está girando'
  const round = phase.value === 'result' ? shownRound.value : null
  if (round) return SCREEN_NOW[round.kind](shortName(round.firstName, round.lastName))
  const prize = selectedPrize.value
  return prize ? `Muestra el premio ${prize.position}: ${prize.name}` : ''
})
</script>

<template>
  <div class="raffle-control" data-tt-area="client">
    <div v-if="state === 'loading'" class="raffle-control__state" role="status">
      Abriendo el control…
    </div>
    <div v-else-if="state === 'failed'" class="raffle-control__state" role="alert">
      <span>No se pudo abrir el control.</span>
      <span class="raffle-control__actions">
        <button
          type="button"
          class="raffle-control__btn raffle-control__btn--primary"
          @click="query.refetch()"
        >
          Intentar otra vez
        </button>
        <RouterLink :to="RAFFLE_PATHS.detail(raffleId)" class="raffle-control__btn"
          >Volver al sorteo</RouterLink
        >
      </span>
    </div>
    <div v-else-if="state === 'closed'" class="raffle-control__state">
      <span>Este sorteo está cerrado.</span>
      <RouterLink :to="RAFFLE_PATHS.detail(raffleId)" class="raffle-control__btn"
        >Volver al sorteo</RouterLink
      >
    </div>
    <template v-else>
      <div class="raffle-control__bar" role="status">
        <span class="raffle-control__link-row">
          <span class="raffle-control__dot" :data-ok="connected" aria-hidden="true" />
          <b>{{ connected ? 'Control activo' : 'Sin conexión. Reintentando…' }}</b>
          <span class="raffle-control__name">{{ live?.name }}</span>
        </span>
        <span v-if="connected" class="raffle-control__hint"
          >La pantalla del directo sigue tus giros</span
        >
        <span class="raffle-control__now">{{ screenNow }}</span>
      </div>
      <LiveOptionsPanel
        :director="director"
        variant="page"
        :show-spin="true"
        :ticket-mode="ticketMode"
        title="Control del sorteo"
      />
    </template>
  </div>
</template>

<style scoped src="./raffle-control.css" />

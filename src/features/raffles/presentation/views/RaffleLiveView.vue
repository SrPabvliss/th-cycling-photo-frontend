<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  onKeyStroke,
  useFullscreen,
  useMediaQuery,
  useSessionStorage,
  useWakeLock,
} from '@vueuse/core'

import { useLiveDirector } from '../../composables/use-live-director'
import { useRaffleDetailQuery } from '../../composables/queries/use-raffle-detail'
import { RAFFLE_PATHS } from '../../routes'
import type { RoundMode } from '../../types/raffle-enums'
import LiveFlash from '../components/LiveFlash/LiveFlash.vue'
import LiveHeader from '../components/LiveHeader/LiveHeader.vue'
import LiveIsland from '../components/LiveIsland/LiveIsland.vue'
import LiveOptionsPanel from '../components/LiveOptionsPanel/LiveOptionsPanel.vue'
import LiveSetup from '../components/LiveSetup/LiveSetup.vue'
import LiveStage from '../components/LiveStage/LiveStage.vue'
import LiveWinnersStrip from '../components/LiveWinnersStrip/LiveWinnersStrip.vue'
import RaffleArea from '../components/RaffleArea/RaffleArea.vue'

// «Antes de empezar», then the live show: the wheel, the dark island and the Options panel on this
// same device, or a clean screen driven from the control page of another device. Outside every
// layout, like the recap: it takes the whole screen.
const route = useRoute()
const router = useRouter()
const raffleId = computed(() => String(route.params.id ?? ''))

// «Con otro dispositivo de control», kept for a reload like the start itself.
const controlledRemotely = useSessionStorage(
  computed(() => `raffle-live-remote:${raffleId.value}`),
  false,
)
const director = useLiveDirector(raffleId, { controlledRemotely })
const {
  live,
  stage,
  island,
  panelOpen,
  flash,
  error,
  query,
  waitingHolders,
  clockAlert,
  revealedPrizes,
} = director
const detail = useRaffleDetailQuery(raffleId)
const ticketMode = computed(() => detail.data.value?.ticketMode ?? null)

const isPhone = useMediaQuery('(max-width: 767px)')
const wakeLock = useWakeLock()
const fullscreen = useFullscreen()

// A reload during the show goes back to the show, not to the two questions.
const started = useSessionStorage(
  computed(() => `raffle-live-started:${raffleId.value}`),
  false,
)
const starting = ref(false)

const backTo = computed(() => RAFFLE_PATHS.detail(raffleId.value))
const queryState = computed<'loading' | 'failed' | 'ready'>(() => {
  if (live.value) return 'ready'
  return query.isError.value ? 'failed' : 'loading'
})
const showSetup = computed(() => !started.value || !!live.value?.closed)

async function keepAwake() {
  if (wakeLock.isSupported.value) await wakeLock.request('screen').catch(() => undefined)
}

if (started.value) void keepAwake()

async function start(mode: RoundMode) {
  starting.value = true
  try {
    if (!(await director.setMode(mode, { flash: false }))) return
    await keepAwake()
    if (fullscreen.isSupported.value && !isPhone.value)
      await fullscreen.enter().catch(() => undefined)
    started.value = true
  } finally {
    starting.value = false
  }
}

async function exit() {
  started.value = false
  if (fullscreen.isFullscreen.value) await fullscreen.exit().catch(() => undefined)
  await router.push(backTo.value)
}

onBeforeUnmount(() => {
  void wakeLock.release()
  if (fullscreen.isFullscreen.value) void fullscreen.exit().catch(() => undefined)
})

onKeyStroke('Escape', () => {
  panelOpen.value = false
})

const remoteConnected = computed(() => !!live.value?.remoteConnected)
/**
 * A connected control drives the show, whatever was chosen in «Antes de empezar»: nothing to tap
 * on this screen, it stays clean for the public; the controls come back when the control leaves.
 */
const clean = computed(() => remoteConnected.value)
watch(clean, (isClean) => {
  if (isClean) panelOpen.value = false
})

const panelSide = computed(() => panelOpen.value && !isPhone.value)
const islandOn = computed(() => island.value.visible)
/** The winners strip, also while someone has to answer (board NR-EsperaA). */
const boardOn = computed(() => !!stage.value?.showWinners || waitingHolders.value.length > 0)
</script>

<template>
  <div v-if="showSetup || queryState !== 'ready'" class="raffle-live-setup">
    <RaffleArea>
      <div v-if="queryState === 'loading'" class="raffle-live-setup__state" role="status">
        Abriendo el directo…
      </div>
      <div v-else-if="queryState === 'failed'" class="raffle-live-setup__state" role="alert">
        <span>No se pudo abrir el directo.</span>
        <span class="raffle-live-setup__actions">
          <button type="button" class="raffle-live-setup__retry" @click="query.refetch()">
            Intentar otra vez
          </button>
          <RouterLink :to="backTo" class="raffle-live-setup__back">Volver al sorteo</RouterLink>
        </span>
      </div>
      <LiveSetup
        v-else
        :raffle-name="live?.name ?? ''"
        :back-to="backTo"
        :initial-mode="stage?.mode ?? 'rehearsal'"
        :closed="!!live?.closed"
        :starting="starting"
        :error="error"
        :remote-connected="remoteConnected"
        v-model:remote="controlledRemotely"
        @start="start"
      />
    </RaffleArea>
  </div>

  <div
    v-else
    class="raffle-live"
    data-tt-area="client"
    :data-panel="panelSide ? 'open' : 'closed'"
    :data-board="boardOn ? 'on' : 'off'"
    :data-island="islandOn ? 'on' : 'off'"
  >
    <LiveHeader
      :raffle-name="live?.name ?? ''"
      :mode="stage?.mode ?? 'rehearsal'"
      :can-fullscreen="fullscreen.isSupported.value && !isPhone"
      :is-fullscreen="fullscreen.isFullscreen.value"
      :controls="!clean"
      @toggle-fullscreen="fullscreen.toggle()"
      @exit="exit"
    />
    <LiveStage :director="director" :compact="panelSide" />
    <LiveWinnersStrip v-if="boardOn && live" :prizes="revealedPrizes" :waiting="waitingHolders" />
    <LiveIsland
      v-if="islandOn"
      :island="island"
      :mode="stage?.mode ?? 'rehearsal'"
      :panel-open="panelOpen"
      :alert="clockAlert"
      @toggle-options="panelOpen = !panelOpen"
      @spin="director.spin()"
      @next="director.next()"
    />
    <LiveOptionsPanel
      v-if="panelOpen && !clean"
      :director="director"
      :variant="isPhone ? 'sheet' : 'side'"
      :ticket-mode="ticketMode"
    />
    <LiveFlash v-if="flash" :kind="flash" />
  </div>
</template>

<style scoped src="./raffle-live.css" />

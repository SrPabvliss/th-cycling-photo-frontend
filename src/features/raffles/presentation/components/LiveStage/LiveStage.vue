<script setup lang="ts">
import { computed } from 'vue'

import { KIND_STAGE_LABEL } from '../../../constants/raffle-copy'
import type { LiveDirector } from '../../../composables/use-live-director'
import { displayName, formatCount, fullName, shortName } from '../../../utils/raffle-format.utils'
import { formatResponseDuration, holderStatus } from '../../../utils/response-clock.utils'
import PrizeFlipCard from '../PrizeFlipCard/PrizeFlipCard.vue'
import RaffleWheel from '../RaffleWheel/RaffleWheel.vue'
import ResponseBar from '../ResponseBar/ResponseBar.vue'

const props = defineProps<{
  director: LiveDirector
  /** The Options panel takes the right column: the stage shrinks. */
  compact?: boolean
}>()

const {
  live,
  phase,
  shownRound,
  shownPrize,
  stage,
  wheel,
  wheelPool,
  wheelHit,
  rules,
  clockNow,
  alternateRankOf,
} = props.director
const { rotation, underPointer } = wheel

const prizeCount = computed(() => live.value?.prizes.length ?? 0)
const kind = computed(() => shownRound.value?.kind ?? stage.value?.kind ?? 'elimination')
const eyebrow = computed(() =>
  shownPrize.value ? `Premio ${shownPrize.value.position} de ${prizeCount.value}` : '',
)
const poolLine = computed(
  () => `En la ruleta: ${formatCount(live.value?.pool.length ?? 0)} tickets`,
)

/** During the stream a prize whose holder did not answer is spun again (board NR-Gana). */
const redraw = computed(
  () =>
    rules.value.window === 'during_live' &&
    !!shownPrize.value &&
    !shownPrize.value.winner &&
    shownPrize.value.released.length > 0,
)

type StageView = 'prize' | 'wheel' | 'suspense' | 'winner' | 'alternate'

const RESULT_VIEW: Record<'elimination' | 'prize' | 'alternate', StageView> = {
  elimination: 'wheel',
  prize: 'winner',
  alternate: 'alternate',
}

/** What the stage shows: the prize, the wheel (spin and elimination), the suspense, the winner. */
const view = computed<StageView>(() => {
  const round = shownRound.value
  if (phase.value === 'spinning') return 'wheel'
  if (phase.value === 'suspense' && round) return 'suspense'
  if (phase.value === 'result' && round) return RESULT_VIEW[round.kind]
  return 'prize'
})

/**
 * The clock of the winner on screen, during the stream only. The live read has the answer
 * («Respondió»); the round has its deadline from the spin.
 */
const winnerClock = computed(() => {
  const round = shownRound.value
  if (rules.value.window !== 'during_live' || !round || round.kind !== 'prize') return null
  const holder = shownPrize.value?.winner
  const sameHolder = holder?.roundId === round.id
  const status = holderStatus(
    {
      deadlineAt: (sameHolder ? holder.deadlineAt : null) ?? round.deadlineAt,
      respondedAt: (sameHolder ? holder.respondedAt : null) ?? round.respondedAt,
    },
    rules.value.minutes,
    clockNow.value,
  )
  return status.state === 'won' ? null : status
})

/** Board NR-Suplente: who the prize passes to if the winner does not answer. */
const alternate = computed(() => {
  const round = shownRound.value
  if (!round || round.kind !== 'alternate') return null
  const rank = alternateRankOf(round)
  const holder = shownPrize.value?.winner
  const winnerName = holder ? fullName(holder.firstName, holder.lastName) : ''
  const time = formatResponseDuration(rules.value.minutes)
  const first = displayName(round.firstName)
  const line = !winnerName
    ? ''
    : rank && rank > 1
      ? `Ganó ${winnerName}. Si no responden ni el ganador ni el suplente ${rank - 1}, el premio pasa a ${first}.`
      : `Ganó ${winnerName}. Si no nos responde en ${time}, el premio pasa a ${first}.`
  const label = rank ? `Suplente ${rank}` : 'Suplente'
  return { eyebrow: `${label} · ${shownPrize.value?.name ?? ''}`, line }
})

const eliminated = computed(
  () => phase.value === 'result' && shownRound.value?.kind === 'elimination',
)
const readout = computed(() =>
  eliminated.value && shownRound.value ? shownRound.value.ticketNumber : underPointer.value,
)
const where = computed(() => shownRound.value?.place ?? '')
</script>

<template>
  <div class="live-stage" :data-view="view" :data-compact="!!compact">
    <!-- The prize of this round -->
    <div v-if="view === 'prize'" class="live-stage__prize">
      <div class="live-stage__photo-box">
        <img
          v-if="shownPrize?.photoUrl"
          :src="shownPrize.photoUrl"
          :alt="shownPrize.name"
          class="live-stage__photo"
        />
        <div v-else class="live-stage__photo live-stage__photo--empty">Foto del premio</div>
      </div>
      <div class="live-stage__text">
        <span class="live-stage__eyebrow live-stage__eyebrow--big">
          {{ redraw ? `${eyebrow} · se sortea de nuevo` : eyebrow }}
        </span>
        <span class="live-stage__display live-stage__prize-name">{{ shownPrize?.name }}</span>
        <span class="live-stage__chip">{{ KIND_STAGE_LABEL[kind] }}</span>
        <span class="live-stage__pool">
          {{ redraw ? `Se acabó el tiempo y no tuvimos respuesta. ${poolLine}` : poolLine }}
        </span>
      </div>
    </div>

    <!-- The wheel while it spins, and the ticket that leaves on an elimination -->
    <div v-else-if="view === 'wheel'" class="live-stage__wheel-stage">
      <div class="live-stage__mini">
        <img
          v-if="shownPrize?.photoUrl"
          :src="shownPrize.photoUrl"
          alt=""
          class="live-stage__mini-photo"
        />
        <div v-else class="live-stage__mini-photo live-stage__photo--empty">Foto del premio</div>
        <div class="live-stage__mini-text">
          <span class="live-stage__eyebrow">{{ eyebrow }}</span>
          <span class="live-stage__display live-stage__mini-name">{{ shownPrize?.name }}</span>
          <span class="live-stage__mini-kind">{{ KIND_STAGE_LABEL[kind] }}</span>
        </div>
      </div>
      <div class="live-stage__wheel-box">
        <RaffleWheel
          class="live-stage__wheel"
          :total="Math.max(1, live?.ticketCount ?? 1)"
          :pool="wheelPool"
          :hit="wheelHit"
          :rotation="rotation"
        />
      </div>
      <div class="live-stage__read" :aria-live="phase === 'spinning' ? 'off' : 'polite'">
        <span class="live-stage__eyebrow live-stage__caption">
          {{ phase === 'spinning' ? 'Girando' : 'Ticket' }}
        </span>
        <span class="live-stage__display live-stage__number" :data-eliminated="eliminated">
          {{ readout }}
        </span>
        <template v-if="eliminated && shownRound">
          <span class="live-stage__elim-name">
            {{ shortName(shownRound.firstName, shownRound.lastName) }}
          </span>
          <span class="live-stage__elim-where">
            {{ where ? `${where} · sale de la ruleta` : 'Sale de la ruleta' }}
          </span>
        </template>
      </div>
    </div>

    <!-- Suspense: the number first -->
    <div v-else-if="view === 'suspense' && shownRound" class="live-stage__suspense" role="status">
      <span class="live-stage__display live-stage__suspense-title">¡Tenemos ganador!</span>
      <span class="live-stage__eyebrow live-stage__suspense-line">
        {{ shownPrize?.name }} · ticket
      </span>
      <span class="live-stage__display live-stage__suspense-number">
        {{ shownRound.ticketNumber }}
      </span>
    </div>

    <!-- The winner: name, place and prize -->
    <div v-else-if="view === 'winner' && shownRound" class="live-stage__prize" role="status">
      <div class="live-stage__photo-box">
        <PrizeFlipCard
          :key="shownRound.id"
          :prize-photo-url="shownPrize?.photoUrl ?? null"
          :prize-name="shownPrize?.name ?? ''"
          :won-photo-url="shownRound.photoUrl"
          tone="won"
        />
      </div>
      <div class="live-stage__text live-stage__text--won">
        <span
          class="live-stage__eyebrow live-stage__eyebrow--big live-stage__eyebrow--gold live-stage__rise"
        >
          Gana: {{ shownPrize?.name }}
        </span>
        <span
          class="live-stage__display live-stage__winner-name live-stage__rise live-stage__rise--2"
        >
          {{ fullName(shownRound.firstName, shownRound.lastName) }}
        </span>
        <span v-if="where" class="live-stage__winner-where live-stage__rise live-stage__rise--3">
          {{ where }}
        </span>
        <span class="live-stage__ticket-row">
          <span class="live-stage__ticket">Ticket {{ shownRound.ticketNumber }}</span>
          <span class="live-stage__bought">Compró en {{ shownRound.eventName }}</span>
        </span>
        <span v-if="winnerClock?.state === 'responded'" class="live-stage__answered">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12l5 5L20 7" />
          </svg>
          Respondió
        </span>
        <div v-else-if="winnerClock" class="live-stage__clock-box">
          <div class="live-stage__clock-row">
            <span class="live-stage__clock-text">
              Te escribimos por WhatsApp. Tienes para responder
            </span>
            <span class="live-stage__display live-stage__clock" role="timer">
              {{ winnerClock.state === 'expired' ? 'Sin respuesta' : winnerClock.clock?.label }}
            </span>
          </div>
          <ResponseBar :left="winnerClock.clock?.left ?? 0" />
        </div>
      </div>
    </div>

    <!-- An alternate spun live, right after the winner (after_live) -->
    <div
      v-else-if="view === 'alternate' && shownRound && alternate"
      class="live-stage__prize"
      role="status"
    >
      <div class="live-stage__photo-box">
        <PrizeFlipCard
          :key="shownRound.id"
          :prize-photo-url="shownPrize?.photoUrl ?? null"
          :prize-name="shownPrize?.name ?? ''"
          :won-photo-url="shownRound.photoUrl"
          tone="alternate"
        />
      </div>
      <div class="live-stage__text live-stage__text--won">
        <span class="live-stage__eyebrow live-stage__eyebrow--big live-stage__rise">
          {{ alternate.eyebrow }}
        </span>
        <span
          class="live-stage__display live-stage__winner-name live-stage__alternate-name live-stage__rise live-stage__rise--2"
        >
          {{ fullName(shownRound.firstName, shownRound.lastName) }}
        </span>
        <span v-if="where" class="live-stage__winner-where live-stage__rise live-stage__rise--3">
          {{ where }}
        </span>
        <span class="live-stage__ticket-row">
          <span class="live-stage__ticket live-stage__ticket--alternate"
            >Ticket {{ shownRound.ticketNumber }}</span
          >
          <span class="live-stage__bought">Compró en {{ shownRound.eventName }}</span>
        </span>
        <span v-if="alternate.line" class="live-stage__alternate-line">{{ alternate.line }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped src="./live-stage.css" />

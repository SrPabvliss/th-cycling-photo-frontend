<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import { KIND_LABEL, VOID_REASON_LABEL } from '../../../constants/raffle-copy'
import type { LiveDirector } from '../../../composables/use-live-director'
import { RAFFLE_PATHS } from '../../../routes'
import type { RoundKind, RoundMode, TicketMode, VoidReason } from '../../../types/raffle-enums'
import type { IRaffleRound } from '../../../types/responses/raffle-live.response'
import { formatCount, fullName, shortName } from '../../../utils/raffle-format.utils'
import { holderStatus, type HolderState } from '../../../utils/response-clock.utils'
import LiveWaitingCard from '../LiveWaitingCard/LiveWaitingCard.vue'

const props = withDefaults(
  defineProps<{
    director: LiveDirector
    showSpin?: boolean
    /** `side`: right column on a computer; `sheet`: above the island on a phone; `page`: the control page. */
    variant?: 'side' | 'sheet' | 'page'
    ticketMode?: TicketMode | null
    /** «Opciones» on the live screen, «Control del sorteo» on the control page. */
    title?: string
  }>(),
  { showSpin: false, variant: 'side', ticketMode: null, title: 'Opciones' },
)

const {
  live,
  stage,
  phase,
  island,
  shownRound,
  prizesWithWinner,
  panelOpen,
  error,
  busy,
  voidPending,
  rules,
  clockNow,
  waitingHolders,
  responsePending,
  alternateRankOf,
} = props.director

const MODES: { value: RoundMode; label: string }[] = [
  { value: 'rehearsal', label: 'Ensayo' },
  { value: 'live', label: 'En vivo' },
]
/** «Suplente» only when the alternates are spun live (`after_live`). */
const kinds = computed<RoundKind[]>(() =>
  rules.value.window === 'after_live' && rules.value.alternatesPerPrize > 0
    ? ['elimination', 'prize', 'alternate']
    : ['elimination', 'prize'],
)
const REASONS = Object.keys(VOID_REASON_LABEL) as VoidReason[]
const NOTE_MAX = 500

const mode = computed(() => stage.value?.mode ?? 'rehearsal')
const modeHelp = computed(() =>
  mode.value === 'rehearsal'
    ? 'Los giros de ensayo no cuentan. Al pasar a en vivo la pantalla se limpia.'
    : 'Los giros cuentan. Si quieres probar algo, vuelve a ensayo: lo del en vivo no se toca.',
)

type PrizeRowState = HolderState | 'redraw'

const PRIZE_ROW_STATE: Record<PrizeRowState, (winner: string, clock: string) => string> = {
  none: () => 'Por sortear',
  redraw: () => 'Se sortea de nuevo',
  won: (winner) => (winner ? `Ganó ${winner}` : 'Ganó'),
  responded: (winner) => (winner ? `Ganó ${winner}` : 'Ganó'),
  waiting: (_, clock) => `Esperando · ${clock}`,
  expired: () => 'Sin respuesta',
}

const prizeRows = computed(() =>
  (live.value?.prizes ?? []).map((prize) => {
    const won = !!prizesWithWinner.value.find((p) => p.id === prize.id)?.hasWinner
    const winner = prize.winner
    // The clocks are the stream's only when the answer is due during it.
    const status =
      rules.value.window === 'during_live'
        ? holderStatus(winner, rules.value.minutes, clockNow.value)
        : { state: winner ? ('won' as const) : ('none' as const), clock: null }
    const state: PrizeRowState =
      status.state === 'none' && won
        ? 'won'
        : status.state === 'none' && prize.released.length > 0
          ? 'redraw'
          : status.state
    const waiting = state === 'waiting' || state === 'expired'
    return {
      id: prize.id,
      position: prize.position,
      name: prize.name,
      won: won && !waiting,
      state,
      selected: stage.value?.prizeId === prize.id,
      // Alternates are spun for a prize that already has its winner.
      locked: won && stage.value?.kind !== 'alternate',
      label: PRIZE_ROW_STATE[state](
        winner ? shortName(winner.firstName, winner.lastName) : '',
        status.clock?.label ?? '',
      ),
    }
  }),
)

const positionOf = (prizeId: string | null) =>
  live.value?.prizes.find((p) => p.id === prizeId)?.position ?? null
const prizeNameOf = (prizeId: string | null) =>
  live.value?.prizes.find((p) => p.id === prizeId)?.name ?? ''

const ROUND_TEXT: Record<RoundKind, (round: IRaffleRound, who: string) => string> = {
  prize: (round, who) => `Premio ${positionOf(round.prizeId) ?? '–'} · ${who}`,
  alternate: (round, who) => `Suplente · premio ${positionOf(round.prizeId) ?? '–'} · ${who}`,
  elimination: (_, who) => `Eliminación · ${who}`,
}

function roundText(round: IRaffleRound): string {
  return ROUND_TEXT[round.kind](
    round,
    `${round.ticketNumber} ${shortName(round.firstName, round.lastName)}`,
  )
}

const ROUND_TAG: Record<RoundKind, (round: IRaffleRound) => string> = {
  prize: () => 'Ganó',
  elimination: () => 'Fuera',
  alternate: (round) => {
    const rank = alternateRankOf(round)
    return rank ? `Suplente ${rank}` : 'Suplente'
  },
}

function roundTag(round: IRaffleRound): string {
  if (round.voidedAt)
    return `Anulada: ${round.voidReason ? VOID_REASON_LABEL[round.voidReason] : ''}`
  if (round.releasedAt) return 'No respondió'
  return ROUND_TAG[round.kind](round)
}

const history = computed(() => [...(live.value?.rounds ?? [])].sort((a, b) => b.seq - a.seq))

const RESULT_TITLE: Record<RoundKind, (round: IRaffleRound) => string> = {
  prize: (round) => `Ganó: ${prizeNameOf(round.prizeId)}`,
  alternate: (round) => `${ROUND_TAG.alternate(round)}: ${prizeNameOf(round.prizeId)}`,
  elimination: (round) => `Eliminado · vuelta ${round.seq}`,
}

/** The result card: a full name only when the round won a prize or a place as alternate. */
const result = computed(() => {
  const round = phase.value === 'result' ? shownRound.value : null
  if (!round) return null
  const won = round.kind !== 'elimination'
  return {
    won,
    title: RESULT_TITLE[round.kind](round),
    who: `Ticket ${round.ticketNumber} · ${won ? fullName(round.firstName, round.lastName) : shortName(round.firstName, round.lastName)}`,
    where: [round.place, round.eventName].filter(Boolean).join(' · '),
  }
})

// What the last answer or release did, for a moment, in the place of its card.
const ACK_MS = 6000
const ack = ref<{ text: string; kind: 'responded' | 'released' } | null>(null)
let ackTimer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(ackTimer))
function showAck(text: string, kind: 'responded' | 'released') {
  ack.value = { text, kind }
  clearTimeout(ackTimer)
  ackTimer = setTimeout(() => (ack.value = null), ACK_MS)
}

function waitOf(roundId: string) {
  return waitingHolders.value.find((w) => w.holder.roundId === roundId) ?? null
}

async function respond(roundId: string) {
  const wait = waitOf(roundId)
  if (!(await props.director.respond(roundId)) || !wait) return
  showAck(
    `${shortName(wait.holder.firstName, wait.holder.lastName)} respondió · ${wait.prize.name} tiene dueño`,
    'responded',
  )
}

async function release(roundId: string) {
  const wait = waitOf(roundId)
  if (!(await props.director.release(roundId)) || !wait) return
  showAck(`${wait.prize.name} quedó listo para girar de nuevo. Gira cuando quieras.`, 'released')
}

const footer = computed(() => {
  const pool = live.value?.pool.length ?? 0
  const people = live.value?.poolPeople ?? 0
  const base = `En la ruleta: ${formatCount(pool)} tickets de ${formatCount(people)} personas`
  if (!props.ticketMode) return base
  return `${base} · ${props.ticketMode === 'per_person' ? 'cada persona gana como máximo un premio' : 'quien gana sigue participando'}`
})

// Void flow
const voiding = ref(false)
const reason = ref<VoidReason>('accidental')
const note = ref('')
watch(
  () => shownRound.value?.id,
  () => {
    voiding.value = false
    reason.value = 'accidental'
    note.value = ''
  },
)

async function confirmVoid() {
  const ok = await props.director.voidShown(
    reason.value,
    reason.value === 'other' ? note.value : undefined,
  )
  if (ok) voiding.value = false
}

// Reset rehearsal
const confirmReset = ref(false)
async function confirmResetRehearsal() {
  if (await props.director.resetRehearsal()) confirmReset.value = false
}

const kindInfoOpen = ref(false)
function closePanel() {
  panelOpen.value = false
}
const raffleId = computed(() => live.value?.id ?? '')
</script>

<template>
  <section
    id="live-options"
    class="live-options"
    :data-variant="variant"
    role="dialog"
    :aria-label="variant === 'page' ? title : 'Opciones del sorteo'"
  >
    <div class="live-options__head">
      <div class="live-options__title-row">
        <span class="live-options__title">{{ title }}</span>
        <button
          v-if="variant !== 'page'"
          type="button"
          class="live-options__close"
          aria-label="Cerrar opciones"
          @click="closePanel"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <div class="live-options__seg" role="radiogroup" aria-label="Modo">
        <button
          v-for="m in MODES"
          :key="m.value"
          type="button"
          role="radio"
          class="live-options__seg-btn live-options__seg-btn--small"
          :aria-checked="mode === m.value"
          :disabled="busy"
          @click="director.setMode(m.value)"
        >
          {{ m.label }}
        </button>
      </div>
      <span class="live-options__help">{{ modeHelp }}</span>
      <template v-if="mode === 'rehearsal'">
        <button
          v-if="!confirmReset"
          type="button"
          class="live-options__link"
          :disabled="busy || !live?.rounds.length"
          @click="confirmReset = true"
        >
          Reiniciar ensayo
        </button>
        <div v-else class="live-options__confirm" role="group" aria-label="Reiniciar ensayo">
          <span>¿Borrar los giros de ensayo?</span>
          <span class="live-options__confirm-actions">
            <button
              type="button"
              class="live-options__btn live-options__btn--danger"
              @click="confirmResetRehearsal"
            >
              Sí, borrar
            </button>
            <button
              type="button"
              class="live-options__btn live-options__btn--ghost"
              @click="confirmReset = false"
            >
              Volver
            </button>
          </span>
        </div>
      </template>
    </div>

    <div class="live-options__body">
      <LiveWaitingCard
        v-for="wait in waitingHolders"
        :key="wait.holder.roundId"
        :wait="wait"
        :minutes="rules.minutes"
        :disabled="responsePending || busy"
        @respond="respond"
        @release="release"
      />
      <p v-if="ack" class="live-options__ack" :data-kind="ack.kind" role="status">{{ ack.text }}</p>

      <div class="live-options__group">
        <span class="live-options__label">Premio de esta vuelta</span>
        <button
          v-for="p in prizeRows"
          :key="p.id"
          type="button"
          class="live-options__prize"
          :data-selected="p.selected"
          :data-won="p.won"
          :data-state="p.state"
          :aria-pressed="p.selected"
          :disabled="p.locked || busy"
          @click="director.setPrize(p.id)"
        >
          <span class="live-options__prize-n">{{ p.position }}</span>
          <span class="live-options__prize-name">{{ p.name }}</span>
          <span class="live-options__prize-state">{{ p.label }}</span>
        </button>
        <span v-if="waitingHolders.length" class="live-options__help">
          Mientras corre el reloj puedes seguir con otro premio. Cuando se acabe, te lo avisamos
          aquí y en la isla.
        </span>
      </div>

      <div class="live-options__group">
        <span class="live-options__label-row">
          <span class="live-options__label">Tipo de vuelta</span>
          <button
            type="button"
            class="live-options__info"
            aria-label="Qué es cada tipo de vuelta"
            :aria-expanded="kindInfoOpen"
            @click="kindInfoOpen = !kindInfoOpen"
          >
            i
          </button>
        </span>
        <span v-if="kindInfoOpen" class="live-options__note" role="note">
          <span><b>Eliminación:</b> el ticket que sale queda fuera de la ruleta y nadie gana.</span>
          <span><b>Por el premio:</b> el ticket que sale gana el premio elegido.</span>
          <span v-if="kinds.includes('alternate')">
            <b>Suplente:</b> el ticket que sale queda de suplente del premio elegido, por si el
            ganador no responde.
          </span>
        </span>
        <div class="live-options__seg" role="radiogroup" aria-label="Tipo de vuelta">
          <button
            v-for="k in kinds"
            :key="k"
            type="button"
            role="radio"
            class="live-options__seg-btn"
            :aria-checked="stage?.kind === k"
            :disabled="busy"
            @click="director.setKind(k)"
          >
            {{ KIND_LABEL[k] }}
          </button>
        </div>
      </div>

      <button
        v-if="showSpin"
        type="button"
        class="live-options__btn live-options__btn--primary live-options__spin"
        :disabled="island.action !== 'spin'"
        @click="director.spin()"
      >
        {{ island.panelSpinLabel }}
      </button>

      <div v-if="result" class="live-options__result" :data-won="result.won">
        <span class="live-options__result-kind">{{ result.title }}</span>
        <span class="live-options__result-who">{{ result.who }}</span>
        <span v-if="result.where" class="live-options__result-where">{{ result.where }}</span>
        <div v-if="!voiding" class="live-options__row">
          <button
            type="button"
            class="live-options__btn live-options__btn--primary live-options__grow"
            @click="director.next()"
          >
            Seguir
          </button>
          <button
            type="button"
            class="live-options__btn live-options__btn--ghost live-options__danger"
            @click="voiding = true"
          >
            Anular vuelta
          </button>
        </div>
        <fieldset v-else class="live-options__void">
          <legend class="live-options__label">Por qué se anula</legend>
          <label v-for="r in REASONS" :key="r" class="live-options__radio">
            <input v-model="reason" type="radio" name="live-void-reason" :value="r" />
            {{ VOID_REASON_LABEL[r] }}
          </label>
          <textarea
            v-if="reason === 'other'"
            v-model="note"
            class="live-options__textarea"
            :maxlength="NOTE_MAX"
            rows="2"
            aria-label="Motivo"
            placeholder="Cuenta el motivo"
          />
          <div class="live-options__row">
            <button
              type="button"
              class="live-options__btn live-options__btn--danger live-options__grow"
              :disabled="voidPending"
              @click="confirmVoid"
            >
              Anular vuelta
            </button>
            <button
              type="button"
              class="live-options__btn live-options__btn--ghost"
              @click="voiding = false"
            >
              Volver
            </button>
          </div>
          <span class="live-options__help">
            El ticket vuelve a la ruleta. La vuelta queda en el historial como anulada.
          </span>
        </fieldset>
      </div>

      <label class="live-options__check">
        <input
          type="checkbox"
          :checked="!!stage?.showWinners"
          @change="director.setShowWinners(($event.target as HTMLInputElement).checked)"
        />
        Mostrar ganadores en la pantalla
      </label>

      <div class="live-options__group live-options__group--tight">
        <span class="live-options__label">Vueltas</span>
        <span v-if="!history.length" class="live-options__help">Todavía no hay vueltas.</span>
        <div
          v-for="round in history"
          :key="round.id"
          class="live-options__round"
          :data-state="round.voidedAt ? 'voided' : round.kind"
        >
          <span class="live-options__round-n">{{ round.seq }}</span>
          <span class="live-options__round-text">{{ roundText(round) }}</span>
          <span class="live-options__round-tag">{{ roundTag(round) }}</span>
        </div>
      </div>

      <p v-if="error" class="live-options__error" role="alert">{{ error }}</p>

      <span class="live-options__help">{{ footer }}</span>

      <div class="live-options__links">
        <RouterLink
          class="live-options__btn live-options__btn--ghost live-options__link-btn"
          :to="RAFFLE_PATHS.winners(raffleId)"
        >
          Ganadores
        </RouterLink>
        <RouterLink
          class="live-options__btn live-options__btn--ghost live-options__link-btn"
          :to="RAFFLE_PATHS.close(raffleId)"
        >
          Terminar el directo
        </RouterLink>
      </div>
    </div>
  </section>
</template>

<style scoped src="./live-options-panel.css" />

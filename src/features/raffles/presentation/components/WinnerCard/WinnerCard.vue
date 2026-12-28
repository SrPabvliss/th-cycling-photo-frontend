<script setup lang="ts">
import { computed, ref, toRef, useId, watch } from 'vue'

import { PRIZE_STATUS_LABEL } from '../../../constants/raffle-copy'
import { useAddPrizeNote } from '../../../composables/mutations/use-add-prize-note'
import { useReleaseRound } from '../../../composables/mutations/use-release-round'
import { useRespondRound } from '../../../composables/mutations/use-respond-round'
import { useUpdatePrizeStatus } from '../../../composables/mutations/use-update-prize-status'
import type { PrizeStatus } from '../../../types/raffle-enums'
import type {
  IRaffleWinner,
  IRaffleWinnerPerson,
} from '../../../types/responses/raffle-winners.response'
import { liveErrorCopy } from '../../../utils/live-error.utils'
import {
  displayName,
  formatRaffleDate,
  formatRaffleDateTime,
  fullName,
} from '../../../utils/raffle-format.utils'
import { deadlineLine, nextAlternate } from '../../../utils/winner-response.utils'
import {
  followUpLog,
  winnerMailSubject,
  winnerMailto,
  winnerMessage,
  winnerWhatsAppUrl,
} from '../../../utils/winner-contact.utils'

const props = defineProps<{
  raffleId: string
  raffleName: string
  row: IRaffleWinner & { winner: IRaffleWinnerPerson }
  canManage: boolean
  /** The server's time, for the deadline. */
  nowMs?: number
}>()

defineEmits<{ back: [] }>()

const STATUSES = Object.keys(PRIZE_STATUS_LABEL) as PrizeStatus[]
const NOTE_MAX = 1000
const FAILED = 'No se pudo guardar. Intenta otra vez.'

const raffleId = toRef(props, 'raffleId')
const statusMutation = useUpdatePrizeStatus(raffleId)
const noteMutation = useAddPrizeNote(raffleId)
const respondMutation = useRespondRound(raffleId)
const releaseMutation = useReleaseRound(raffleId)

const winner = computed(() => props.row.winner)
const name = computed(() => fullName(winner.value.firstName, winner.value.lastName))
const paidDay = computed(() => formatRaffleDate(winner.value.paidAt))
const now = computed(() => props.nowMs ?? Date.now())
const role = computed(() => {
  const w = winner.value
  const label = w.isAlternate
    ? w.alternateRank
      ? `Suplente ${w.alternateRank}`
      : 'Suplente'
    : null
  return [label, w.place].filter(Boolean).join(' · ')
})

/** A confirmed or delivered prize clearly got its answer: no clock nor «Respondió» for it. */
const ANSWERED_STATUSES = new Set<PrizeStatus>(['confirmed', 'delivered'])

/** «Responde hasta» while nobody marked an answer; «Respondió» once someone did. */
const answer = computed(() => {
  const w = winner.value
  if (w.respondedAt) return { key: 'Respondió', value: formatRaffleDateTime(w.respondedAt) }
  if (w.deadlineAt && !ANSWERED_STATUSES.has(props.row.prize.status)) {
    return { key: 'Responde hasta', value: deadlineLine(w.deadlineAt, now.value) }
  }
  return null
})

const passTo = computed(() => nextAlternate(props.row, now.value))
const busyResponse = computed(
  () => respondMutation.isPending.value || releaseMutation.isPending.value,
)

async function respond() {
  if (!props.canManage || busyResponse.value) return
  error.value = null
  try {
    await respondMutation.mutateAsync(winner.value.roundId)
  } catch (err) {
    error.value = liveErrorCopy(err)
  }
}

async function pass() {
  if (!props.canManage || busyResponse.value) return
  error.value = null
  try {
    await releaseMutation.mutateAsync(winner.value.roundId)
  } catch (err) {
    error.value = liveErrorCopy(err)
  }
}

const message = computed(() =>
  winnerMessage({
    firstName: displayName(winner.value.firstName),
    prizeName: props.row.prize.name,
    raffleName: props.raffleName,
    ticketNumber: winner.value.ticketNumber,
  }),
)
const whatsAppUrl = computed(() =>
  winner.value.phone ? winnerWhatsAppUrl(winner.value.phone, message.value) : null,
)
const mailUrl = computed(() =>
  winner.value.email
    ? winnerMailto(
        winner.value.email,
        winnerMailSubject({ prizeName: props.row.prize.name, raffleName: props.raffleName }),
        message.value,
      )
    : null,
)

// During the stream a released holder means the prize was spun again; after it, the server's
// notes already say who did not answer.
const log = computed(() =>
  followUpLog(
    winner.value,
    props.row.notes,
    props.row.response.window === 'during_live' ? props.row.released : [],
  ),
)

// The chosen status shows at once; the winners read confirms it.
const pendingStatus = ref<PrizeStatus | null>(null)
const status = computed(() => pendingStatus.value ?? props.row.prize.status)
const error = ref<string | null>(null)

// The winners page may be on the screen of the stream: the phone and the email stay hidden until
// someone taps for them, per card. The two buttons work without showing them.
const contactShown = ref(false)
const contactId = useId()

watch(
  () => props.row.prize.id,
  () => {
    pendingStatus.value = null
    error.value = null
    note.value = ''
    contactShown.value = false
  },
)

async function setStatus(next: PrizeStatus) {
  if (!props.canManage || next === status.value || statusMutation.isPending.value) return
  error.value = null
  pendingStatus.value = next
  try {
    await statusMutation.mutateAsync({ prizeId: props.row.prize.id, status: next })
  } catch {
    error.value = FAILED
  } finally {
    pendingStatus.value = null
  }
}

const note = ref('')
async function addNote() {
  const text = note.value.trim()
  if (!props.canManage || !text || noteMutation.isPending.value) return
  error.value = null
  try {
    await noteMutation.mutateAsync({ prizeId: props.row.prize.id, text })
    note.value = ''
  } catch {
    error.value = FAILED
  }
}
</script>

<template>
  <section class="winner-card raffle-card" :aria-label="`Ficha de ${name}`">
    <button type="button" class="winner-card__back" @click="$emit('back')">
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
        <path d="M15 5l-7 7 7 7" />
      </svg>
      Todos los ganadores
    </button>

    <div class="winner-card__head">
      <span class="raffle-eyebrow">Premio {{ row.prize.position }} · {{ row.prize.name }}</span>
      <span class="winner-card__name">{{ name }}</span>
      <span v-if="role" class="winner-card__muted">{{ role }}</span>
    </div>

    <dl class="winner-card__facts">
      <div>
        <dt>Ganó con</dt>
        <dd>Ticket {{ winner.ticketNumber }} · vuelta {{ winner.roundSeq }}</dd>
      </div>
      <div>
        <dt>Sus tickets</dt>
        <dd>{{ winner.ticketNumbers.join(', ') }}</dd>
      </div>
      <div>
        <dt>Compra</dt>
        <dd>{{ winner.eventName }}</dd>
      </div>
      <div v-if="winner.photoUrl">
        <dt>Foto ganadora</dt>
        <dd>
          <a :href="winner.photoUrl" target="_blank" rel="noopener" class="winner-card__photo-link">
            {{ winner.photoFilename ?? 'Ver foto' }}
          </a>
        </dd>
      </div>
      <div v-if="winner.bibNumber">
        <dt>Placa · pagado</dt>
        <dd>{{ winner.bibNumber }} · {{ paidDay }}</dd>
      </div>
      <div v-else>
        <dt>Pagado</dt>
        <dd>{{ paidDay }}</dd>
      </div>
    </dl>

    <div v-if="answer || row.alternates.length" class="winner-card__answer" data-test="answer">
      <div v-if="answer" class="winner-card__answer-row">
        <span class="winner-card__answer-key">{{ answer.key }}</span>
        <span class="winner-card__answer-value" :data-done="!!winner.respondedAt">{{
          answer.value
        }}</span>
      </div>
      <div v-for="alt in row.alternates" :key="alt.roundId" class="winner-card__answer-row">
        <span class="winner-card__answer-key">Suplente {{ alt.rank }}</span>
        <span class="winner-card__answer-value">
          {{ fullName(alt.firstName, alt.lastName) }} · ticket {{ alt.ticketNumber }}
        </span>
      </div>
      <button
        v-if="canManage && answer && !winner.respondedAt"
        type="button"
        class="winner-card__btn winner-card__btn--ghost winner-card__responded"
        :disabled="busyResponse"
        @click="respond"
      >
        Respondió
      </button>
    </div>

    <hr class="winner-card__rule" />

    <div class="winner-card__block">
      <span class="winner-card__label">Contacto</span>
      <div v-if="contactShown" :id="contactId" class="winner-card__contacts" data-test="contact">
        <span class="winner-card__contact">{{ winner.phone ?? 'Sin teléfono' }}</span>
        <span class="winner-card__contact">{{ winner.email ?? 'Sin correo' }}</span>
      </div>
      <button
        type="button"
        class="winner-card__reveal"
        :aria-controls="contactId"
        :aria-expanded="contactShown"
        @click="contactShown = !contactShown"
      >
        {{ contactShown ? 'Ocultar contacto' : 'Ver contacto' }}
      </button>
      <div class="winner-card__message">{{ message }}</div>
      <div class="winner-card__buttons">
        <a
          v-if="whatsAppUrl"
          :href="whatsAppUrl"
          target="_blank"
          rel="noopener"
          class="winner-card__btn winner-card__btn--primary"
        >
          Escribir por WhatsApp
        </a>
        <span v-else class="winner-card__btn winner-card__btn--primary" aria-disabled="true">
          Escribir por WhatsApp
        </span>
        <a v-if="mailUrl" :href="mailUrl" class="winner-card__btn winner-card__btn--ghost"
          >Escribir correo</a
        >
        <span v-else class="winner-card__btn winner-card__btn--ghost" aria-disabled="true">
          Escribir correo
        </span>
      </div>
      <span class="winner-card__hint"
        >Los dos abren el mensaje ya escrito; lo revisas antes de enviarlo.</span
      >
    </div>

    <hr class="winner-card__rule" />

    <div class="winner-card__block">
      <span class="winner-card__label" id="winner-status-label">Estado del premio</span>
      <div class="winner-card__states" role="radiogroup" aria-labelledby="winner-status-label">
        <button
          v-for="s in STATUSES"
          :key="s"
          type="button"
          role="radio"
          class="winner-card__state"
          :class="{ 'prize-status': status === s }"
          :data-status="s"
          :aria-checked="status === s"
          :disabled="!canManage"
          @click="setStatus(s)"
        >
          {{ PRIZE_STATUS_LABEL[s] }}
        </button>
      </div>
      <div v-if="passTo && canManage" class="winner-card__pass" role="status">
        <span class="winner-card__pass-text">
          {{ displayName(winner.firstName) }} no respondió. El premio puede pasar a
          {{ fullName(passTo.firstName, passTo.lastName) }}, que salió de suplente en el directo.
        </span>
        <button
          type="button"
          class="winner-card__btn winner-card__btn--primary"
          :disabled="busyResponse"
          @click="pass"
        >
          Pasar al suplente {{ passTo.rank }} · {{ fullName(passTo.firstName, passTo.lastName) }}
        </button>
      </div>
    </div>

    <div class="winner-card__block winner-card__block--tight">
      <span class="winner-card__label">Seguimiento</span>
      <div v-for="(entry, i) in log" :key="i" class="winner-card__log">
        <span class="winner-card__when">{{ entry.when }}</span>
        <span class="winner-card__what">{{ entry.what }}</span>
      </div>
      <form v-if="canManage" class="winner-card__note" @submit.prevent="addNote">
        <input
          v-model="note"
          class="winner-card__input"
          type="text"
          :maxlength="NOTE_MAX"
          placeholder="Agregar una nota"
          aria-label="Agregar una nota"
          :disabled="noteMutation.isPending.value"
        />
        <button
          type="submit"
          class="winner-card__btn winner-card__btn--ghost winner-card__save"
          :disabled="!note.trim() || noteMutation.isPending.value"
        >
          Guardar
        </button>
      </form>
      <p v-if="error" class="raffle-error" role="alert">{{ error }}</p>
    </div>
  </section>
</template>

<style scoped src="../../styles/raffle-page.css" />
<style scoped src="../../styles/prize-status.css" />
<style scoped src="./winner-card.css" />

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { NButton } from 'naive-ui'

import { useCreateRaffle } from '../../composables/mutations/use-create-raffle'
import { useUploadPrizePhoto } from '../../composables/mutations/use-upload-prize-photo'
import { useRafflePreviewQuery } from '../../composables/queries/use-raffle-preview'
import { useRaffleForm, type RaffleFormStep } from '../../composables/use-raffle-form'
import { RULE_LINE, TICKET_MODE_SUMMARY } from '../../constants/raffle-copy'
import { RAFFLE_PATHS } from '../../routes'
import type { IModeCount } from '../../types/raffle-enums'
import { responseRulesSummary } from '../../utils/response-clock.utils'
import {
  formatCount,
  formatRaffleDateTime,
  formatRaffleDayMonth,
  formatRafflePeriod,
  formatWeekdayParts,
  plural,
} from '../../utils/raffle-format.utils'
import RaffleArea from '../components/RaffleArea/RaffleArea.vue'
import RaffleDataFields from '../components/RaffleDataFields/RaffleDataFields.vue'
import RaffleParticipationFields from '../components/RaffleParticipationFields/RaffleParticipationFields.vue'
import RafflePrizesFields from '../components/RafflePrizesFields/RafflePrizesFields.vue'
import RaffleResponseFields from '../components/RaffleResponseFields/RaffleResponseFields.vue'
import RaffleStepTrail from '../components/RaffleStepTrail/RaffleStepTrail.vue'

const TOTAL_STEPS = 5
const FORM_STEPS: RaffleFormStep[] = [1, 2, 3, 4]
/** Steps whose error sits under its field; the others say it above the buttons. */
const INLINE_ERROR_STEPS = new Set<number>([1, 4])

const router = useRouter()
const form = useRaffleForm()
const { state, stepErrors } = form

const { data: preview } = useRafflePreviewQuery(form.previewCriteria)
const { mutateAsync: uploadPhoto } = useUploadPrizePhoto()
const { mutateAsync: createRaffle, isPending: creating } = useCreateRaffle()

const step = ref(1)
const direction = ref<'forward' | 'back'>('forward')
const shownError = ref<string | null>(null)
const created = ref<{
  id: string
  name: string
  scheduledAt: Date
  count: IModeCount
  prizes: number
} | null>(null)

// The error goes away as soon as what it said is fixed, even if the step has another one left.
watch(
  () => (step.value <= FORM_STEPS.length ? stepErrors.value[step.value as RaffleFormStep] : null),
  (error) => {
    if (error !== shownError.value) shownError.value = null
  },
)

const inlineError = computed(() => (INLINE_ERROR_STEPS.has(step.value) ? shownError.value : null))
const footError = computed(() => (INLINE_ERROR_STEPS.has(step.value) ? null : shownError.value))

function goTo(target: number): void {
  direction.value = target < step.value ? 'back' : 'forward'
  step.value = target
  shownError.value = null
}

function next(): void {
  const error = stepErrors.value[step.value as RaffleFormStep]
  if (error) {
    shownError.value = error
    return
  }
  goTo(step.value + 1)
}

const count = computed<IModeCount | null>(() => {
  if (form.noEventChosen.value) return { tickets: 0, people: 0 }
  return preview.value?.modes[state.ticketMode] ?? null
})

const eventsSummary = computed(() => {
  if (state.allEvents) return 'todos los eventos'
  const names = (preview.value?.events ?? [])
    .filter((event) => state.eventIds.includes(event.id))
    .map((event) => event.name)
  return names.length ? names.join(', ') : 'ningún evento elegido'
})

const prizesSummary = computed(() =>
  state.prizes
    .map((prize) => prize.name.trim())
    .filter(Boolean)
    .join(' · '),
)

const scheduledLabel = computed(() =>
  state.scheduledAt === null ? '' : formatRaffleDateTime(new Date(state.scheduledAt)),
)

async function submit(): Promise<void> {
  const failing = FORM_STEPS.find((n) => stepErrors.value[n])
  if (failing) {
    goTo(failing)
    shownError.value = stepErrors.value[failing]
    return
  }
  const request = form.toRequest()
  const { id } = await createRaffle(request)
  created.value = {
    id,
    name: request.name,
    scheduledAt: new Date(request.scheduledAt),
    count: count.value ?? { tickets: 0, people: 0 },
    prizes: request.prizes.length,
  }
}

const createdText = computed(() => {
  if (!created.value) return ''
  const when = created.value.scheduledAt
  const weekday = formatWeekdayParts(when).weekday.toLowerCase()
  return `«${created.value.name}» está listo. Puedes ensayarlo cuando quieras; el directo es el ${weekday} ${formatRaffleDayMonth(when)}, ${formatWeekdayParts(when).time}.`
})

function pickPhoto(prizeKey: string, file: File): void {
  void form.uploadPrizePhoto(prizeKey, file, uploadPhoto)
}

const cancel = () => router.push(RAFFLE_PATHS.list())
</script>

<template>
  <RaffleArea>
    <div class="raffle-page">
      <div v-if="created" class="raffle-create__created">
        <div class="raffle-card raffle-create__created-card">
          <svg
            class="raffle-create__illustration"
            viewBox="0 0 160 128"
            fill="none"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle class="ilu-soft" cx="80" cy="64" r="56" />
            <path class="ilu-mountain" d="M22 100 L56 60 L70 76 L94 46 L138 100 Z" />
            <path class="ilu-paper" d="M94 46 L102 56 L97 55 L93 59 L88 54 Z" />
            <path class="ilu-ink-line" d="M18 100 H142" stroke-width="3" />
            <rect class="ilu-post" x="40" y="52" width="12" height="48" rx="3" stroke-width="3" />
            <rect class="ilu-post" x="108" y="52" width="12" height="48" rx="3" stroke-width="3" />
            <rect class="ilu-paper" x="33.5" y="31.5" width="93" height="23" rx="6" />
            <path
              class="ilu-accent"
              d="M36 33.5 h11 v10 h-11 Z M58 33.5 h11 v10 h-11 Z M80 33.5 h11 v10 h-11 Z M102 33.5 h11 v10 h-11 Z M47 43.5 h11 v10 h-11 Z M69 43.5 h11 v10 h-11 Z M91 43.5 h11 v10 h-11 Z M113 43.5 h11 v10 h-11 Z"
            />
            <rect
              class="ilu-ink-line"
              x="32"
              y="30"
              width="96"
              height="26"
              rx="7"
              stroke-width="3"
            />
          </svg>
          <h1 class="raffle-create__created-title">Sorteo creado</h1>
          <p class="raffle-create__created-text">{{ createdText }}</p>
          <div class="raffle-create__tiles">
            <span class="raffle-create__tile">{{
              plural(created.count.people, 'persona', 'personas')
            }}</span>
            <span class="raffle-create__tile">{{
              plural(created.count.tickets, 'ticket', 'tickets')
            }}</span>
            <span class="raffle-create__tile">{{
              plural(created.prizes, 'premio', 'premios')
            }}</span>
          </div>
          <div class="raffle-create__created-actions">
            <NButton @click="router.push(RAFFLE_PATHS.list())">Volver a Sorteos</NButton>
            <NButton type="primary" @click="router.push(RAFFLE_PATHS.detail(created.id))">
              Ver el sorteo
            </NButton>
          </div>
        </div>
      </div>

      <div v-else class="raffle-create">
        <RouterLink :to="RAFFLE_PATHS.list()" class="raffle-back">‹ Sorteos</RouterLink>
        <div class="raffle-card raffle-create__card">
          <RaffleStepTrail :step="step" :total="TOTAL_STEPS" />

          <div class="raffle-create__body">
            <div :key="step" class="raffle-create__screen" :data-direction="direction">
              <RaffleDataFields v-if="step === 1" :form="form" :error="inlineError" />
              <RaffleParticipationFields v-else-if="step === 2" :form="form" :preview="preview" />
              <RafflePrizesFields v-else-if="step === 3" :form="form" @pick-photo="pickPhoto" />
              <RaffleResponseFields v-else-if="step === 4" :form="form" :error="inlineError" />
              <div v-else class="raffle-create__review">
                <div class="raffle-create__review-head">
                  <h1 class="raffle-create__review-title">Revisa y crea</h1>
                  <p class="raffle-create__review-subtitle">
                    Así queda el sorteo. Después de crearlo puedes editarlo hasta la primera vuelta
                    en vivo.
                  </p>
                </div>
                <div class="raffle-create__sumrow">
                  <span class="raffle-create__sumkey">Sorteo</span>
                  <span class="raffle-create__sumvalue">
                    {{ state.name.trim() }}<br />
                    <span class="raffle-create__muted">Directo: {{ scheduledLabel }}</span>
                  </span>
                  <button type="button" class="raffle-create__change" @click="goTo(1)">
                    Cambiar
                  </button>
                </div>
                <div class="raffle-create__sumrow">
                  <span class="raffle-create__sumkey">Quién participa</span>
                  <span class="raffle-create__sumvalue">
                    Pedidos pagados {{ formatRafflePeriod(state.paidFrom, state.paidTo) }} ·
                    {{ eventsSummary }}<br />
                    {{ state.includeGifted ? 'con auspiciados' : 'sin auspiciados' }} ·
                    {{ TICKET_MODE_SUMMARY[state.ticketMode] }}
                  </span>
                  <button type="button" class="raffle-create__change" @click="goTo(2)">
                    Cambiar
                  </button>
                </div>
                <div class="raffle-create__sumrow">
                  <span class="raffle-create__sumkey">Tickets</span>
                  <span class="raffle-create__sumvalue">
                    <b>{{ count ? formatCount(count.tickets) : '—' }}</b> de
                    <b>{{ count ? formatCount(count.people) : '—' }}</b> personas<br />
                    <span class="raffle-create__muted">{{ RULE_LINE[state.ticketMode] }}</span>
                  </span>
                  <button type="button" class="raffle-create__change" @click="goTo(2)">
                    Cambiar
                  </button>
                </div>
                <div class="raffle-create__sumrow">
                  <span class="raffle-create__sumkey">Premios</span>
                  <span class="raffle-create__sumvalue">{{ prizesSummary }}</span>
                  <button type="button" class="raffle-create__change" @click="goTo(3)">
                    Cambiar
                  </button>
                </div>
                <div class="raffle-create__sumrow">
                  <span class="raffle-create__sumkey">Si no responde</span>
                  <span class="raffle-create__sumvalue">{{
                    responseRulesSummary(form.responseRules.value)
                  }}</span>
                  <button type="button" class="raffle-create__change" @click="goTo(4)">
                    Cambiar
                  </button>
                </div>
              </div>
            </div>
          </div>

          <p v-if="footError" class="raffle-error" role="alert">{{ footError }}</p>

          <div class="raffle-create__foot">
            <NButton v-if="step > 1" @click="goTo(step - 1)">Atrás</NButton>
            <NButton v-else @click="cancel">Cancelar</NButton>
            <NButton v-if="step < TOTAL_STEPS" type="primary" @click="next">Continuar</NButton>
            <NButton v-else type="primary" :loading="creating" :disabled="creating" @click="submit">
              Crear sorteo
            </NButton>
          </div>
        </div>
      </div>
    </div>
  </RaffleArea>
</template>

<style scoped src="../styles/raffle-page.css" />
<style scoped src="./raffle-create-view.css" />

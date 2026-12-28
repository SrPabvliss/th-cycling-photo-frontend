<script setup lang="ts">
import { computed } from 'vue'
import { NInputNumber } from 'naive-ui'

import { ALTERNATES_CHOICES, DURING_LIVE_MINUTES } from '../../../constants/raffle-copy'
import type { RaffleForm, ResponseUnit } from '../../../composables/use-raffle-form'

// Board NR-CrearB: «Si un ganador no responde», step 4 of the create flow and a section of edit.
const props = withDefaults(
  defineProps<{
    form: RaffleForm
    headingLevel?: 1 | 2
    /** The step error, shown under the time it is about. */
    error?: string | null
  }>(),
  { headingLevel: 1, error: null },
)

const state = props.form.state

const UNITS: { value: ResponseUnit; label: string }[] = [
  { value: 'hours', label: 'horas' },
  { value: 'days', label: 'días' },
]

/** A raffle saved with other minutes (from another screen) keeps its value as a choice. */
const minuteChoices = computed(() => {
  const list: number[] = [...DURING_LIVE_MINUTES]
  if (!list.includes(state.duringMinutes)) list.push(state.duringMinutes)
  return list.sort((a, b) => a - b)
})

const alternatesLabel = (n: number) => (n === 1 ? '1 suplente' : `${n} suplentes`)
</script>

<template>
  <div class="rf-section">
    <div class="rf-head">
      <component :is="`h${headingLevel}`" class="rf-title">Si un ganador no responde</component>
      <p class="rf-subtitle">Cuánto tiempo tiene para respondernos y qué pasa si no lo hace.</p>
    </div>

    <div class="raffle-response" role="radiogroup" aria-label="Cuándo tiene que responder">
      <label class="raffle-response__option" :data-on="state.responseWindow === 'during_live'">
        <input
          v-model="state.responseWindow"
          type="radio"
          name="raffle-response-window"
          class="rf-radio"
          value="during_live"
        />
        <span class="raffle-response__option-text">
          <span class="raffle-response__option-title">Durante el directo</span>
          <span class="raffle-response__option-help">
            Le escribimos apenas gana. Si no responde a tiempo, ese premio se vuelve a sortear en
            vivo.
          </span>
        </span>
      </label>
      <div v-if="state.responseWindow === 'during_live'" class="raffle-response__more">
        <span class="raffle-response__label" id="raffle-response-minutes"
          >Tiempo para responder</span
        >
        <div class="raffle-response__seg" role="group" aria-labelledby="raffle-response-minutes">
          <button
            v-for="m in minuteChoices"
            :key="m"
            type="button"
            class="raffle-response__seg-btn"
            :aria-pressed="state.duringMinutes === m"
            @click="state.duringMinutes = m"
          >
            {{ m }} min
          </button>
        </div>
        <span class="rf-help">
          Se ve en la pantalla del directo. Mientras corre, puedes seguir con los otros premios.
        </span>
      </div>

      <label class="raffle-response__option" :data-on="state.responseWindow === 'after_live'">
        <input
          v-model="state.responseWindow"
          type="radio"
          name="raffle-response-window"
          class="rf-radio"
          value="after_live"
        />
        <span class="raffle-response__option-text">
          <span class="raffle-response__option-title">Después del directo</span>
          <span class="raffle-response__option-help">
            Tiene horas o días para responder. Por eso, en el directo se giran suplentes para cada
            premio.
          </span>
        </span>
      </label>
      <div v-if="state.responseWindow === 'after_live'" class="raffle-response__more">
        <div class="raffle-response__block">
          <span class="raffle-response__label" id="raffle-response-after"
            >Tiempo para responder</span
          >
          <div class="raffle-response__amount" role="group" aria-labelledby="raffle-response-after">
            <NInputNumber
              v-model:value="state.afterAmount"
              :min="1"
              :precision="0"
              :show-button="false"
              :status="error ? 'error' : undefined"
              :input-props="{ 'aria-label': 'Cantidad', inputmode: 'numeric' }"
              class="raffle-response__number"
            />
            <div class="raffle-response__seg" role="group" aria-label="Unidad">
              <button
                v-for="u in UNITS"
                :key="u.value"
                type="button"
                class="raffle-response__seg-btn"
                :aria-pressed="state.afterUnit === u.value"
                @click="state.afterUnit = u.value"
              >
                {{ u.label }}
              </button>
            </div>
          </div>
          <span v-if="error" class="raffle-response__error" role="alert">{{ error }}</span>
        </div>
        <div class="raffle-response__block">
          <span class="raffle-response__label" id="raffle-response-alternates"
            >Suplentes por premio</span
          >
          <div
            class="raffle-response__seg"
            role="group"
            aria-labelledby="raffle-response-alternates"
          >
            <button
              v-for="n in ALTERNATES_CHOICES"
              :key="n"
              type="button"
              class="raffle-response__seg-btn"
              :aria-pressed="state.alternatesPerPrize === n"
              @click="state.alternatesPerPrize = n"
            >
              {{ alternatesLabel(n) }}
            </button>
          </div>
          <span class="rf-help">
            Se giran en vivo justo después de cada ganador. Si el ganador no responde, el premio
            pasa al suplente sin otro directo.
          </span>
        </div>
      </div>

      <label class="raffle-response__option" :data-on="state.responseWindow === 'manual'">
        <input
          v-model="state.responseWindow"
          type="radio"
          name="raffle-response-window"
          class="rf-radio"
          value="manual"
        />
        <span class="raffle-response__option-text">
          <span class="raffle-response__option-title">No hacer nada</span>
          <span class="raffle-response__option-help">
            Sin plazo ni suplentes. El premio queda con quien ganó y tú decides después qué hacer si
            no lo reclama.
          </span>
        </span>
      </label>
    </div>
    <span class="rf-help">Lo que elijas queda en las reglas del acta.</span>
  </div>
</template>

<style scoped src="../../styles/raffle-fields.css" />
<style scoped src="./raffle-response-fields.css" />

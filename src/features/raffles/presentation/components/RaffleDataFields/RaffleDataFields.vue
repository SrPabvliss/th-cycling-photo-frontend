<script setup lang="ts">
import { NDatePicker, NInput } from 'naive-ui'

import { RAFFLE_FORM_ERROR } from '../../../constants/raffle-copy'
import { DEFAULT_LIVE_TIME, type RaffleForm } from '../../../composables/use-raffle-form'

const props = withDefaults(
  defineProps<{
    form: RaffleForm
    headingLevel?: 1 | 2
    /** The step error, shown under the field it is about. */
    error?: string | null
  }>(),
  { headingLevel: 1, error: null },
)

const state = props.form.state

const pad = (n: number) => String(n).padStart(2, '0')

// The first pick of a day lands at 20:00; once there is a value, a new day keeps its time.
function defaultTime(): string {
  if (state.scheduledAt === null) return DEFAULT_LIVE_TIME
  const d = new Date(state.scheduledAt)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:00`
}
</script>

<template>
  <div class="rf-section">
    <div class="rf-head">
      <component :is="`h${headingLevel}`" class="rf-title">Datos del sorteo</component>
      <p class="rf-subtitle">Cómo se llama y cuándo es el directo.</p>
    </div>
    <label class="rf-field">
      Nombre del sorteo
      <NInput
        v-model:value="state.name"
        placeholder="Ej.: Sorteo de fin de año 2026"
        :maxlength="120"
        :status="error === RAFFLE_FORM_ERROR.NAME ? 'error' : undefined"
        :input-props="{ 'aria-label': 'Nombre del sorteo' }"
      />
      <span v-if="error === RAFFLE_FORM_ERROR.NAME" class="rf-error" role="alert">{{ error }}</span>
    </label>
    <label class="rf-field">
      Fecha y hora del directo
      <NDatePicker
        v-model:value="state.scheduledAt"
        type="datetime"
        format="d MMM yyyy, HH:mm"
        time-picker-format="HH:mm"
        :default-time="defaultTime"
        placeholder="Elige el día y la hora"
        :actions="['confirm']"
        :status="error === RAFFLE_FORM_ERROR.SCHEDULED_AT ? 'error' : undefined"
        :input-props="{ 'aria-label': 'Fecha y hora del directo' }"
        class="raffle-data-fields__picker"
      />
      <span v-if="error === RAFFLE_FORM_ERROR.SCHEDULED_AT" class="rf-error" role="alert">
        {{ error }}
      </span>
      <span class="rf-help">
        Solo para saber cuándo es. El sorteo empieza cuando lo inicias desde el control.
      </span>
    </label>
  </div>
</template>

<style scoped src="../../styles/raffle-fields.css" />
<style scoped>
.raffle-data-fields__picker {
  width: 100%;
}
</style>

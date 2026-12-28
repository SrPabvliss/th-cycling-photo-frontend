<script setup lang="ts">
import { computed } from 'vue'

import type { IWaitingHolder } from '../../../composables/use-live-director'
import { formatRaffleTime, shortName } from '../../../utils/raffle-format.utils'
import { formatResponseDuration } from '../../../utils/response-clock.utils'
import ResponseBar from '../ResponseBar/ResponseBar.vue'

const MINUTE = 60_000

// Board NR-Control: one card per holder who has to answer during the stream. «Sortear de nuevo»
// waits for the clock; the clock never acts alone.
const props = defineProps<{
  wait: IWaitingHolder
  minutes: number
  /** An answer or a release is on its way, or the wheel is busy. */
  disabled: boolean
}>()

defineEmits<{
  respond: [roundId: string]
  release: [roundId: string]
}>()

const who = computed(() => shortName(props.wait.holder.firstName, props.wait.holder.lastName))
const expired = computed(() => props.wait.status.state === 'expired')
const clock = computed(() => props.wait.status.clock)
const startedAt = computed(() => {
  const deadline = props.wait.holder.deadlineAt
  return deadline ? formatRaffleTime(new Date(deadline.getTime() - props.minutes * MINUTE)) : ''
})
</script>

<template>
  <div v-if="!expired" class="live-waiting" data-state="waiting">
    <span class="live-waiting__eyebrow">Esperando respuesta</span>
    <div class="live-waiting__row">
      <span class="live-waiting__who">{{ who }} · ticket {{ wait.holder.ticketNumber }}</span>
      <span class="live-waiting__clock" role="timer">{{ clock?.label }}</span>
    </div>
    <span class="live-waiting__text">
      {{ wait.prize.name
      }}<template v-if="startedAt"> · le escribiste por WhatsApp a las {{ startedAt }}</template>
    </span>
    <ResponseBar :left="clock?.left ?? 0" />
    <div class="live-waiting__actions">
      <button
        type="button"
        class="live-waiting__btn live-waiting__btn--primary"
        :disabled="disabled"
        @click="$emit('respond', wait.holder.roundId)"
      >
        Respondió
      </button>
      <button type="button" class="live-waiting__btn live-waiting__btn--ghost" disabled>
        Sortear de nuevo en {{ clock?.label }}
      </button>
    </div>
  </div>
  <div v-else class="live-waiting" data-state="expired" role="status">
    <span class="live-waiting__eyebrow">Se acabó el tiempo</span>
    <span class="live-waiting__who"
      >{{ who }} no respondió en {{ formatResponseDuration(minutes) }}</span
    >
    <span class="live-waiting__text">
      Si lo sorteas de nuevo, sus tickets salen de la ruleta y queda en el acta como «no respondió».
    </span>
    <button
      type="button"
      class="live-waiting__btn live-waiting__btn--primary"
      :disabled="disabled"
      @click="$emit('release', wait.holder.roundId)"
    >
      Sortear de nuevo {{ wait.prize.name }}
    </button>
    <button
      type="button"
      class="live-waiting__btn live-waiting__btn--ghost"
      :disabled="disabled"
      @click="$emit('respond', wait.holder.roundId)"
    >
      Sí respondió, a última hora
    </button>
  </div>
</template>

<style scoped src="./live-waiting-card.css" />

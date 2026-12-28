<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { NButton } from 'naive-ui'
import { useClipboard } from '@vueuse/core'

import { RAFFLE_PATHS } from '../../../routes'
import type { RaffleStatus } from '../../../types/raffle-enums'

const props = defineProps<{
  raffleId: string
  status: RaffleStatus
}>()

const router = useRouter()

const liveUrl = computed(() => `${window.location.origin}${RAFFLE_PATHS.live(props.raffleId)}`)
const { copy, copied } = useClipboard({ source: liveUrl, copiedDuring: 2400 })
</script>

<template>
  <section class="raffle-live-day">
    <h2 class="raffle-live-day__title">El día del sorteo</h2>
    <div class="raffle-live-day__row">
      <span class="raffle-live-day__icon" aria-hidden="true">
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M10 8.5l5.5 3.5-5.5 3.5z" />
        </svg>
      </span>
      <span class="raffle-live-day__text">
        <b class="raffle-live-day__name">Directo</b>
        <span class="raffle-live-day__help">
          Ábrelo en el dispositivo con el que vas a transmitir. Antes de empezar eliges si lo
          manejas ahí mismo o desde otro dispositivo.
        </span>
      </span>
      <span class="raffle-live-day__actions">
        <span v-if="copied" class="raffle-live-day__copied" role="status">Enlace copiado</span>
        <NButton class="raffle-live-day__ghost" @click="copy()">Copiar enlace</NButton>
        <NButton
          v-if="status !== 'closed'"
          class="raffle-live-day__ghost"
          @click="router.push(RAFFLE_PATHS.control(raffleId))"
        >
          Control
        </NButton>
        <NButton
          v-if="status !== 'closed'"
          type="primary"
          class="raffle-live-day__go"
          @click="router.push(RAFFLE_PATHS.live(raffleId))"
        >
          Ir al directo
        </NButton>
      </span>
    </div>
    <div v-if="status !== 'ready'" class="raffle-live-day__after">
      <NButton class="raffle-live-day__ghost" @click="router.push(RAFFLE_PATHS.winners(raffleId))"
        >Ganadores</NButton
      >
      <NButton
        v-if="status === 'closed'"
        class="raffle-live-day__ghost"
        @click="router.push(RAFFLE_PATHS.record(raffleId))"
      >
        Acta
      </NButton>
    </div>
  </section>
</template>

<style scoped src="./raffle-live-day-card.css" />

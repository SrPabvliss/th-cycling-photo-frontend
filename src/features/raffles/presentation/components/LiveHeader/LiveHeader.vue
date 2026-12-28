<script setup lang="ts">
import helmetUrl from '@/assets/brand/helmet-dark.svg'

import type { RoundMode } from '../../../types/raffle-enums'

withDefaults(
  defineProps<{
    raffleName: string
    mode: RoundMode
    canFullscreen: boolean
    isFullscreen: boolean
    /** False while a remote control drives the show: the screen stays clean for the public. */
    controls?: boolean
  }>(),
  { controls: true },
)

defineEmits<{
  toggleFullscreen: []
  exit: []
}>()
</script>

<template>
  <header class="live-header">
    <div class="live-header__brand">
      <img :src="helmetUrl" alt="" class="live-header__logo" />
      <span class="live-header__wordmark">TITAN TV</span>
    </div>
    <div class="live-header__side">
      <span class="live-header__name">{{ raffleName }}</span>
      <span v-if="mode === 'rehearsal'" class="live-header__chip live-header__chip--rehearsal">
        Ensayo · no cuenta
      </span>
      <span v-else class="live-header__chip live-header__chip--live">
        <span class="live-header__dot" aria-hidden="true" />En vivo
      </span>
      <button
        v-if="controls && canFullscreen"
        type="button"
        class="live-header__icon"
        :aria-label="isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'"
        @click="$emit('toggleFullscreen')"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path v-if="isFullscreen" d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
          <path v-else d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        </svg>
      </button>
      <button v-if="controls" type="button" class="live-header__exit" @click="$emit('exit')">
        Salir
      </button>
    </div>
  </header>
</template>

<style scoped src="./live-header.css" />

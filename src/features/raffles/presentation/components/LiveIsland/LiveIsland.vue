<script setup lang="ts">
import type { RoundMode } from '../../../types/raffle-enums'
import type { IslandState } from '../../../utils/island-state.utils'

withDefaults(
  defineProps<{
    island: IslandState
    mode: RoundMode
    panelOpen: boolean
    /** A short notice above the island: a response clock reached 0. */
    alert?: string | null
  }>(),
  { alert: null },
)

defineEmits<{
  toggleOptions: []
  spin: []
  next: []
}>()
</script>

<template>
  <div class="live-island" role="toolbar" aria-label="Controles del sorteo">
    <span v-if="alert" class="live-island__alert" role="status">{{ alert }}</span>
    <button
      type="button"
      class="live-island__options"
      aria-label="Opciones"
      aria-controls="live-options"
      :aria-expanded="panelOpen"
      @click="$emit('toggleOptions')"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.9"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
        <circle cx="16" cy="7" r="2" />
        <circle cx="10" cy="17" r="2" />
      </svg>
      <span class="live-island__options-label">Opciones</span>
    </button>
    <span class="live-island__status">
      <b class="live-island__title">{{ island.title }}</b>
      <span class="live-island__subtitle" :data-mode="mode">{{ island.subtitle }}</span>
    </span>
    <button
      type="button"
      class="live-island__main"
      :disabled="island.disabled"
      @click="island.action === 'continue' ? $emit('next') : $emit('spin')"
    >
      {{ island.label }}
    </button>
  </div>
</template>

<style scoped src="./live-island.css" />

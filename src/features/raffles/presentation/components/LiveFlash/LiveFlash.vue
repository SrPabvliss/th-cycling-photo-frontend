<script setup lang="ts">
import type { LiveFlashKind } from '../../../composables/use-live-director'

defineProps<{ kind: LiveFlashKind }>()
</script>

<template>
  <div class="live-flash" role="status" :data-kind="kind">
    <template v-if="kind === 'live'">
      <span class="live-flash__eyebrow">
        <span class="live-flash__dot" aria-hidden="true" />
        <span>Ahora sí</span>
      </span>
      <span class="live-flash__big">En vivo</span>
      <span class="live-flash__line">Desde aquí los giros cuentan</span>
    </template>
    <template v-else>
      <span class="live-flash__eyebrow">Giros de prueba</span>
      <span class="live-flash__big">Ensayo</span>
      <span class="live-flash__line">Estos giros no cuentan</span>
    </template>
  </div>
</template>

<style scoped src="./live-flash.css" />

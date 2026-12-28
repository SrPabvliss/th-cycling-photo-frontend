<script setup lang="ts" generic="T extends string">
import type { IRaffleRailSection } from './raffle-section-rail.types'

defineProps<{
  sections: IRaffleRailSection<T>[]
}>()

const active = defineModel<T>({ required: true })
</script>

<template>
  <nav class="raffle-section-rail" aria-label="Partes del sorteo">
    <button
      v-for="section in sections"
      :key="section.id"
      type="button"
      class="raffle-section-rail__item"
      :aria-current="active === section.id ? 'page' : undefined"
      @click="active = section.id"
    >
      <span class="raffle-section-rail__long">{{ section.label }}</span>
      <span class="raffle-section-rail__short">{{ section.short ?? section.label }}</span>
    </button>
  </nav>
</template>

<style scoped src="./raffle-section-rail.css" />

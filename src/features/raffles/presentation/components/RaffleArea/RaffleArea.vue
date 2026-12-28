<script setup lang="ts">
import { provide, ref } from 'vue'
import { NConfigProvider, dateEsAR, esAR } from 'naive-ui'

import { naiveThemeFor } from '@/core/theme/naive-theme'

import { RAFFLE_AREA_EL } from './raffle-area-key'

// The raffle views live in the organizer panel but wear the awana look: the client tokens rule
// under this element and the naive pieces inside take the client theme.
const area = ref<HTMLElement | null>(null)
provide(RAFFLE_AREA_EL, area)

const theme = naiveThemeFor('client', 'light')
</script>

<template>
  <div ref="area" data-tt-area="client" class="raffle-area">
    <NConfigProvider v-bind="theme" :locale="esAR" :date-locale="dateEsAR" abstract>
      <slot />
    </NConfigProvider>
  </div>
</template>

<style scoped src="./raffle-area.css" />

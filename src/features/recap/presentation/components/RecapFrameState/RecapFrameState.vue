<script setup lang="ts">
import { NButton } from 'naive-ui'

import helmetDarkUrl from '@/assets/brand/helmet-dark.svg'
import type { ProblemKind } from '@/core/http/problem-kind'
import { EmptyState } from '@/shared/components/empty-state'
import { ErrorState } from '@/shared/components/loading'

import './recap-frame-state.css'

/**
 * What the recap frame shows while there is no recap to play: the app's own splash while it is on
 * its way, the passport with an empty slot for a person who has none, and the app's usual "did
 * not load" block (words and drawing by cause) when it could not be read.
 */
defineProps<{
  state: 'loading' | 'missing' | 'failed'
  /** Why it could not be read; only with `failed`. */
  problem?: ProblemKind
  /** A retry is on its way. */
  retrying?: boolean
}>()
const emit = defineEmits<{ retry: []; back: [] }>()
</script>

<template>
  <!-- The frame is dark in both schemes: this block takes the dark tokens whatever the app has. -->
  <div class="recap-state" data-tt-area="client" data-tt-scheme="dark" :data-state="state">
    <div v-if="state === 'loading'" class="recap-state__splash" role="status">
      <span class="recap-state__badge" aria-hidden="true">
        <img class="recap-state__logo" :src="helmetDarkUrl" alt="" />
      </span>
      <span class="recap-state__wordmark" aria-hidden="true">TITAN TV</span>
      <span class="recap-state__mountain" aria-hidden="true">
        <span class="recap-state__dot" />
      </span>
      <p class="recap-state__caption">Cargando tu recap</p>
    </div>

    <EmptyState
      v-else-if="state === 'missing'"
      illustration="pasaporteVacio"
      title="No tienes un recap del 2026"
      text="El recap se arma para las cuentas registradas hasta el 25 de diciembre de 2026."
      :heading-level="1"
    >
      <template #actions>
        <NButton type="primary" @click="emit('back')">Ir a Mis fotos</NButton>
      </template>
    </EmptyState>

    <ErrorState
      v-else
      what="tu recap"
      stacked
      :kind="problem"
      :retrying="retrying"
      @retry="emit('retry')"
    />
  </div>
</template>

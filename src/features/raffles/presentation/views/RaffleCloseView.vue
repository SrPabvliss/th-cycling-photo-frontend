<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NButton } from 'naive-ui'

import { LoadBoundary, TtSkeleton } from '@/shared/components/loading'

import { useCloseRaffle } from '../../composables/mutations/use-close-raffle'
import { useRaffleDetailQuery } from '../../composables/queries/use-raffle-detail'
import { RAFFLE_PATHS } from '../../routes'
import type { PrizeStatus } from '../../types/raffle-enums'
import { liveErrorCopy } from '../../utils/live-error.utils'
import {
  formatCount,
  formatRaffleDayMonth,
  formatRaffleTime,
} from '../../utils/raffle-format.utils'
import RaffleArea from '../components/RaffleArea/RaffleArea.vue'
import RaffleStatusChip from '../components/RaffleStatusChip/RaffleStatusChip.vue'

// Pantalla 7 · Cerrar el sorteo: how it ended, the record, and the close that cannot be undone.
const route = useRoute()
const router = useRouter()
const id = computed(() => String(route.params.id ?? ''))
const { data: detail, status, error, isFetching, refetch } = useRaffleDetailQuery(id)
const closeMutation = useCloseRaffle(id)

/** Lower-case follow-up words, one and many, in the order the board lists them. */
const FOLLOW_UP_WORDS: [PrizeStatus, string, string][] = [
  ['delivered', 'entregado', 'entregados'],
  ['confirmed', 'confirmado', 'confirmados'],
  ['contacted', 'contactado', 'contactados'],
  ['to_contact', 'por contactar', 'por contactar'],
  ['undeliverable', 'no se pudo entregar', 'no se pudieron entregar'],
]

const liveRounds = computed(() => {
  const r = detail.value?.rounds
  if (!r) return ''
  if (!r.liveVoided) return formatCount(r.live)
  return `${formatCount(r.live)}, ${r.liveVoided === 1 ? 'una anulada' : `${r.liveVoided} anuladas`}`
})

const withWinner = computed(() => detail.value?.prizes.filter((p) => p.hasWinner) ?? [])
const withoutWinner = computed(() => (detail.value?.prizes.length ?? 0) - withWinner.value.length)

const followUp = computed(() => {
  const counts = new Map<PrizeStatus, number>()
  for (const p of withWinner.value) counts.set(p.status, (counts.get(p.status) ?? 0) + 1)
  const parts = FOLLOW_UP_WORDS.flatMap(([key, one, many]) => {
    const n = counts.get(key) ?? 0
    return n ? [`${n} ${n === 1 ? one : many}`] : []
  })
  return parts.length ? parts.join(' · ') : 'Sin ganadores todavía'
})

const missingWarning = computed(() => {
  const n = withoutWinner.value
  if (n <= 0) return null
  return n === 1
    ? 'Queda 1 premio sin ganador. Puedes cerrar igual.'
    : `Quedan ${n} premios sin ganador. Puedes cerrar igual.`
})

const closedLine = computed(() => {
  const at = detail.value?.closedAt
  if (!at) return ''
  return `Sorteo cerrado el ${formatRaffleDayMonth(at)}, ${formatRaffleTime(at)}. Queda en la lista de sorteos con su historial y su acta.`
})

const confirming = ref(false)
const closeError = ref<string | null>(null)

async function close() {
  closeError.value = null
  try {
    await closeMutation.mutateAsync()
    confirming.value = false
  } catch (err) {
    closeError.value = liveErrorCopy(err)
    void refetch()
  }
}
</script>

<template>
  <RaffleArea>
    <div class="raffle-page">
      <LoadBoundary
        :status="status"
        :error="error"
        :refreshing="isFetching"
        stacked
        what="el sorteo"
        @retry="refetch()"
      >
        <template #skeleton>
          <div class="raffle-close__skeleton">
            <TtSkeleton height="34px" width="320px" radius="text" />
            <TtSkeleton height="260px" radius="l" />
          </div>
        </template>

        <template v-if="detail">
          <header class="raffle-close__header">
            <RouterLink :to="RAFFLE_PATHS.detail(detail.id)" class="raffle-back"
              >‹ {{ detail.name }}</RouterLink
            >
            <div class="raffle-close__title-row">
              <h1 class="raffle-close__title">Cerrar el sorteo</h1>
              <RaffleStatusChip :status="detail.status" />
            </div>
          </header>

          <div class="raffle-close__grid">
            <section class="raffle-card raffle-close__card">
              <span class="raffle-eyebrow">Cómo quedó</span>
              <dl class="raffle-close__facts">
                <div>
                  <dt>Vueltas en vivo</dt>
                  <dd>{{ liveRounds }}</dd>
                </div>
                <div>
                  <dt>Ganadores</dt>
                  <dd>{{ withWinner.length }} de {{ detail.prizes.length }} premios</dd>
                </div>
                <div>
                  <dt>Seguimiento</dt>
                  <dd>{{ followUp }}</dd>
                </div>
                <div>
                  <dt>Tickets en la lista</dt>
                  <dd>
                    {{ formatCount(detail.counts.tickets) }} de
                    {{ formatCount(detail.counts.people) }} personas
                  </dd>
                </div>
                <div>
                  <dt>Vueltas de ensayo</dt>
                  <dd>{{ formatCount(detail.rounds.rehearsal) }}, no cuentan</dd>
                </div>
              </dl>
              <RouterLink :to="RAFFLE_PATHS.winners(detail.id)" class="raffle-close__link">
                Ver ganadores y contacto
              </RouterLink>
            </section>

            <section class="raffle-card raffle-close__card raffle-close__card--gap">
              <span class="raffle-eyebrow">Acta del sorteo</span>
              <span class="raffle-close__text">
                Un PDF con todo lo que pasó, para guardarlo o mostrarlo si alguien pregunta:
              </span>
              <ul class="raffle-close__list">
                <li>la lista de tickets tal como quedó congelada</li>
                <li>las reglas del sorteo</li>
                <li>
                  cada vuelta en vivo: hora, premio, tipo, ticket, persona y, si se anuló, por qué
                </li>
                <li>los ganadores de cada premio</li>
              </ul>
              <NButton
                class="raffle-close__start"
                @click="router.push(RAFFLE_PATHS.record(detail.id))"
              >
                Descargar acta (PDF)
              </NButton>
            </section>
          </div>

          <section class="raffle-card raffle-close__bottom">
            <template v-if="detail.status !== 'closed'">
              <p v-if="missingWarning" class="raffle-close__warn" role="note">
                {{ missingWarning }}
              </p>
              <p v-if="detail.rounds.live === 0" class="raffle-close__warn" role="note">
                No hubo giros en vivo; el acta lo dirá.
              </p>
              <div class="raffle-close__row">
                <span class="raffle-close__text raffle-close__text--wide">
                  Al cerrarlo ya no se pueden hacer vueltas ni anularlas, y se borran las vueltas de
                  ensayo. El seguimiento de los ganadores sigue abierto.
                </span>
                <NButton v-if="!confirming" type="primary" @click="confirming = true">
                  Cerrar el sorteo
                </NButton>
              </div>
              <div
                v-if="confirming"
                class="raffle-close__confirm"
                role="group"
                aria-label="Confirmar cierre"
              >
                <span class="raffle-close__confirm-text"
                  >¿Cerrar el sorteo «{{ detail.name }}»? No se puede reabrir.</span
                >
                <NButton type="primary" :loading="closeMutation.isPending.value" @click="close">
                  Sí, cerrar
                </NButton>
                <NButton :disabled="closeMutation.isPending.value" @click="confirming = false"
                  >Volver</NButton
                >
              </div>
              <p v-if="closeError" class="raffle-error" role="alert">{{ closeError }}</p>
            </template>
            <div v-else class="raffle-close__row">
              <span class="raffle-close__text">{{ closedLine }}</span>
              <div class="raffle-close__actions">
                <NButton @click="router.push(RAFFLE_PATHS.list())">Volver a Sorteos</NButton>
                <NButton type="primary" @click="router.push(RAFFLE_PATHS.create())"
                  >Crear sorteo nuevo</NButton
                >
              </div>
            </div>
          </section>
        </template>
      </LoadBoundary>
    </div>
  </RaffleArea>
</template>

<style scoped src="../styles/raffle-page.css" />
<style scoped src="./raffle-close-view.css" />

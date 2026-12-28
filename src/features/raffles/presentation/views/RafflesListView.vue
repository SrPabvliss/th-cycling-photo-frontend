<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { NButton } from 'naive-ui'

import { PERMISSIONS } from '@/core/auth/permissions'
import { usePermissions } from '@/core/auth/use-permissions'
import { LoadBoundary, TtSkeleton } from '@/shared/components/loading'

import { useRafflesListQuery } from '../../composables/queries/use-raffles-list'
import { RAFFLE_STATUS_LABEL } from '../../constants/raffle-copy'
import { RAFFLE_PATHS } from '../../routes'
import type { IRaffleListItem } from '../../types/responses/raffle-list.response'
import {
  daysUntil,
  formatCount,
  formatRaffleDateTime,
  formatRafflePeriod,
  formatRaffleTime,
  formatWeekdayParts,
  plural,
} from '../../utils/raffle-format.utils'
import RaffleArea from '../components/RaffleArea/RaffleArea.vue'
import RaffleStatusChip from '../components/RaffleStatusChip/RaffleStatusChip.vue'

const router = useRouter()
const { has } = usePermissions()
const canManage = computed(() => has(PERMISSIONS.RAFFLE_MANAGE))

const { data: raffles, status, error, isFetching, refetch } = useRafflesListQuery()

const period = (raffle: IRaffleListItem) =>
  `Pedidos pagados ${formatRafflePeriod(raffle.paidFrom, raffle.paidTo)}`

// On a phone the next open raffle leads as a card of its own; the rest follow as a list.
const featured = computed(
  () =>
    [...(raffles.value ?? [])]
      .filter((raffle) => raffle.status !== 'closed')
      .sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime())[0],
)
const others = computed(() =>
  (raffles.value ?? []).filter((raffle) => raffle.id !== featured.value?.id),
)
const othersLabel = computed(() =>
  others.value.every((raffle) => raffle.status === 'closed') ? 'Anteriores' : 'Otros sorteos',
)

function countdown(raffle: IRaffleListItem): string {
  if (raffle.status === 'in_progress') return 'En vivo'
  const days = daysUntil(raffle.scheduledAt, new Date())
  if (days === 0) return 'Hoy'
  if (days === 1) return 'Falta 1 día'
  return days > 1 ? `Faltan ${days} días` : ''
}

function dayTile(raffle: IRaffleListItem) {
  const parts = formatWeekdayParts(raffle.scheduledAt)
  return { day: parts.day, month: parts.monthYear.split(' ')[0] }
}

const create = () => router.push(RAFFLE_PATHS.create())
</script>

<template>
  <RaffleArea>
    <div class="raffle-page">
      <div class="raffles-list__head">
        <div class="raffles-list__titles">
          <h1 class="raffles-list__title">Sorteos</h1>
          <p class="raffles-list__subtitle">
            Sorteos en vivo entre los compradores. Cada sorteo guarda sus premios, sus vueltas y sus
            ganadores.
          </p>
        </div>
        <NButton v-if="canManage" type="primary" class="raffles-list__create" @click="create">
          Crear sorteo
        </NButton>
      </div>

      <LoadBoundary
        :status="status"
        :error="error"
        :empty="raffles?.length === 0"
        :refreshing="isFetching"
        what="los sorteos"
        @retry="refetch()"
      >
        <template #skeleton>
          <div class="raffle-card raffles-list__table">
            <div class="raffles-list__row raffles-list__row--head" aria-hidden="true">
              <span>Sorteo</span><span>Estado</span><span>Tickets</span><span>Premios</span>
              <span>Directo</span>
            </div>
            <div v-for="n in 3" :key="n" class="raffles-list__row">
              <TtSkeleton height="40px" radius="text" />
              <TtSkeleton height="24px" width="64px" radius="pill" />
              <TtSkeleton height="20px" radius="text" />
              <TtSkeleton height="20px" width="24px" radius="text" />
              <TtSkeleton height="20px" radius="text" />
            </div>
          </div>
        </template>

        <template #empty>
          <div class="raffle-card raffles-list__empty">
            <p class="raffles-list__empty-text">Todavía no hay sorteos.</p>
            <NButton v-if="canManage" type="primary" @click="create">Crear sorteo</NButton>
          </div>
        </template>

        <!-- From 768 px: one table, a row per raffle. -->
        <div class="raffle-card raffles-list__table raffles-list__wide">
          <div class="raffles-list__row raffles-list__row--head">
            <span>Sorteo</span><span>Estado</span><span>Tickets</span><span>Premios</span>
            <span>Directo</span>
          </div>
          <RouterLink
            v-for="raffle in raffles"
            :key="raffle.id"
            :to="RAFFLE_PATHS.detail(raffle.id)"
            class="raffles-list__row raffles-list__link"
          >
            <span class="raffles-list__name-cell">
              <span class="raffles-list__name">{{ raffle.name }}</span>
              <span class="raffles-list__period">{{ period(raffle) }}</span>
            </span>
            <span><RaffleStatusChip :status="raffle.status" /></span>
            <span class="raffles-list__cell">
              {{ formatCount(raffle.tickets) }} · {{ plural(raffle.people, 'persona', 'personas') }}
            </span>
            <span class="raffles-list__cell">{{ raffle.prizes }}</span>
            <span class="raffles-list__cell">{{ formatRaffleDateTime(raffle.scheduledAt) }}</span>
          </RouterLink>
        </div>

        <!-- Under 768 px: the next raffle as a card, then the rest. Every card is one tap. -->
        <div class="raffles-list__narrow">
          <RouterLink
            v-if="featured"
            :to="RAFFLE_PATHS.detail(featured.id)"
            class="raffles-list__featured"
          >
            <span class="raffles-list__featured-eyebrow">
              Próximo sorteo · {{ RAFFLE_STATUS_LABEL[featured.status] }}
            </span>
            <span class="raffles-list__featured-name">{{ featured.name }}</span>
            <span class="raffles-list__featured-when">
              <span class="raffle-display raffles-list__featured-day">
                {{ dayTile(featured).day }} {{ dayTile(featured).month }}
              </span>
              <span class="raffles-list__featured-time">
                {{ formatRaffleTime(featured.scheduledAt) }}
              </span>
            </span>
            <span v-if="countdown(featured)" class="raffles-list__featured-countdown">
              {{ countdown(featured) }}
            </span>
            <span class="raffles-list__featured-kpis">
              <span class="raffles-list__kpi">
                <span class="raffle-display raffles-list__kpi-n">{{
                  formatCount(featured.people)
                }}</span>
                <span class="raffles-list__kpi-label">personas</span>
              </span>
              <span class="raffles-list__kpi">
                <span class="raffle-display raffles-list__kpi-n">{{
                  formatCount(featured.tickets)
                }}</span>
                <span class="raffles-list__kpi-label">tickets</span>
              </span>
              <span class="raffles-list__kpi">
                <span class="raffle-display raffles-list__kpi-n">{{ featured.prizes }}</span>
                <span class="raffles-list__kpi-label">premios</span>
              </span>
            </span>
            <span class="raffles-list__featured-cta">Ver sorteo</span>
          </RouterLink>

          <div v-if="others.length" class="raffles-list__others">
            <span v-if="featured" class="raffle-eyebrow">{{ othersLabel }}</span>
            <RouterLink
              v-for="raffle in others"
              :key="raffle.id"
              :to="RAFFLE_PATHS.detail(raffle.id)"
              class="raffle-card raffles-list__item"
            >
              <span class="raffles-list__tile" :data-status="raffle.status">
                <span class="raffle-display raffles-list__tile-day">{{ dayTile(raffle).day }}</span>
                <span class="raffle-display raffles-list__tile-month">{{
                  dayTile(raffle).month
                }}</span>
              </span>
              <span class="raffles-list__item-text">
                <span class="raffles-list__item-name">{{ raffle.name }}</span>
                <span class="raffles-list__item-meta">
                  <RaffleStatusChip :status="raffle.status" size="s" />
                  <span>{{ plural(raffle.prizes, 'premio', 'premios') }}</span>
                </span>
                <span class="raffles-list__period">{{ period(raffle) }}</span>
              </span>
              <svg
                class="raffles-list__chevron"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M9 6l6 6-6 6" />
              </svg>
            </RouterLink>
          </div>
        </div>
      </LoadBoundary>

      <p class="raffles-list__footnote">
        Un sorteo cerrado queda aquí, de solo lectura, con su historial y su acta.
      </p>
    </div>
  </RaffleArea>
</template>

<style scoped src="../styles/raffle-page.css" />
<style scoped src="./raffles-list-view.css" />

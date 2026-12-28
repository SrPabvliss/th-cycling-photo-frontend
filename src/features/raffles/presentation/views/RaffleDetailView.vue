<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NButton } from 'naive-ui'
import { refDebounced } from '@vueuse/core'

import { PERMISSIONS } from '@/core/auth/permissions'
import { usePermissions } from '@/core/auth/use-permissions'
import { LoadBoundary, TtSkeleton } from '@/shared/components/loading'

import { useRaffleDetailQuery } from '../../composables/queries/use-raffle-detail'
import { useRaffleParticipantsQuery } from '../../composables/queries/use-raffle-participants'
import type { IRaffleParticipantFilters } from '../../constants/query-keys'
import { RAFFLE_PATHS } from '../../routes'
import type { IRaffleDetail } from '../../types/responses/raffle-detail.response'
import { participantGroups } from '../../utils/participant-groups.utils'
import { daysUntil, formatCount, formatWeekdayParts, plural } from '../../utils/raffle-format.utils'
import RaffleArea from '../components/RaffleArea/RaffleArea.vue'
import RaffleListState from '../components/RaffleListState/RaffleListState.vue'
import RaffleLiveDayCard from '../components/RaffleLiveDayCard/RaffleLiveDayCard.vue'
import RaffleParticipantsTab from '../components/RaffleParticipantsTab/RaffleParticipantsTab.vue'
import RafflePrizesTab from '../components/RafflePrizesTab/RafflePrizesTab.vue'
import RaffleRulesCard from '../components/RaffleRulesCard/RaffleRulesCard.vue'
import RaffleStatusChip from '../components/RaffleStatusChip/RaffleStatusChip.vue'

type DetailTab = 'prizes' | 'participants'

const TABS: { id: DetailTab; label: string }[] = [
  { id: 'prizes', label: 'Premios' },
  { id: 'participants', label: 'Participantes' },
]

const route = useRoute()
const router = useRouter()
const { has } = usePermissions()
const canManage = computed(() => has(PERMISSIONS.RAFFLE_MANAGE))

const id = computed(() => String(route.params.id ?? ''))
const { data: detail, status, error, isFetching, refetch } = useRaffleDetailQuery(id)

const tab = ref<DetailTab>('prizes')

const date = computed(() => (detail.value ? formatWeekdayParts(detail.value.scheduledAt) : null))

function countdownOf(raffle: IRaffleDetail): string {
  if (raffle.status === 'in_progress') return 'En vivo'
  if (raffle.status === 'closed') return 'Cerrado'
  const days = daysUntil(raffle.scheduledAt, new Date())
  if (days === 0) return 'Hoy'
  if (days === 1) return 'Falta 1 día'
  return days > 1 ? `Faltan ${days} días` : ''
}

const countdown = computed(() => (detail.value ? countdownOf(detail.value) : ''))

// The chip beside it already says «En curso» or «Cerrado»: only the days left go in this line.
const shortWhen = computed(() => {
  if (!detail.value || !date.value) return ''
  const month = date.value.monthYear.split(' ')[0]?.toLowerCase() ?? ''
  const left = detail.value.status === 'ready' ? countdown.value : ''
  return [`${date.value.weekday.slice(0, 3)} ${date.value.day} ${month}`, date.value.time, left]
    .filter(Boolean)
    .join(' · ')
})

// Participantes: search by name or ticket number, and the ticket groups of the mode.
const search = ref('')
const debouncedSearch = refDebounced(search, 300)
const group = ref(0)

const groups = computed(() =>
  detail.value ? participantGroups(detail.value.ticketMode, detail.value.ticketsPerPerson) : [],
)

watch(groups, (list) => {
  if (group.value >= list.length) group.value = 0
})

const filters = computed<IRaffleParticipantFilters>(() => {
  const chosen = groups.value[group.value]
  return {
    search: debouncedSearch.value.trim(),
    minTickets: chosen?.minTickets,
    maxTickets: chosen?.maxTickets,
  }
})

const participantsQuery = useRaffleParticipantsQuery(id, filters)
const participants = computed(
  () => participantsQuery.data.value?.pages.flatMap((page) => page.items) ?? [],
)
const participantsTotal = computed(() => {
  const pages = participantsQuery.data.value?.pages ?? []
  return pages[pages.length - 1]?.pagination.total ?? 0
})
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
          <div class="raffle-detail__skeleton">
            <TtSkeleton height="34px" width="320px" radius="text" />
            <TtSkeleton height="300px" radius="l" />
            <TtSkeleton height="120px" radius="l" />
          </div>
        </template>

        <template v-if="detail && date">
          <header class="raffle-detail__header">
            <div class="raffle-detail__titles">
              <div class="raffle-detail__topline">
                <RouterLink :to="RAFFLE_PATHS.list()" class="raffle-back">‹ Sorteos</RouterLink>
                <NButton
                  v-if="canManage && detail.editable"
                  class="raffle-detail__edit raffle-detail__narrow-only"
                  @click="router.push(RAFFLE_PATHS.edit(detail.id))"
                >
                  Editar
                </NButton>
              </div>
              <div class="raffle-detail__name-row">
                <h1 class="raffle-detail__name">{{ detail.name }}</h1>
                <RaffleStatusChip :status="detail.status" class="raffle-detail__wide-only" />
              </div>
              <span class="raffle-detail__short raffle-detail__narrow-only">
                <RaffleStatusChip :status="detail.status" size="s" />
                <span>{{ shortWhen }}</span>
              </span>
            </div>
            <NButton
              v-if="canManage && detail.editable"
              class="raffle-detail__wide-only"
              @click="router.push(RAFFLE_PATHS.edit(detail.id))"
            >
              Editar
            </NButton>
          </header>

          <div class="raffle-detail__overview">
            <div class="raffle-card raffle-detail__top">
              <div class="raffle-detail__date" aria-hidden="true">
                <span class="raffle-detail__date-group">
                  <span class="raffle-detail__weekday">{{ date.weekday }}</span>
                  <span class="raffle-display raffle-detail__day">{{ date.day }}</span>
                  <span class="raffle-display raffle-detail__month">{{ date.monthYear }}</span>
                </span>
                <span class="raffle-detail__date-group">
                  <span class="raffle-detail__time">{{ date.time }}</span>
                  <span class="raffle-detail__countdown">{{ countdown }}</span>
                </span>
              </div>
              <div class="raffle-detail__kpis">
                <span class="raffle-detail__kpi">
                  <span class="raffle-eyebrow raffle-detail__kpi-key">Personas</span>
                  <span class="raffle-display raffle-detail__kpi-n">{{
                    formatCount(detail.counts.people)
                  }}</span>
                  <span class="raffle-detail__kpi-label">personas</span>
                </span>
                <span class="raffle-detail__kpi">
                  <span class="raffle-eyebrow raffle-detail__kpi-key">Tickets</span>
                  <span class="raffle-display raffle-detail__kpi-n">{{
                    formatCount(detail.counts.tickets)
                  }}</span>
                  <span class="raffle-detail__kpi-label">tickets</span>
                  <span v-if="detail.counts.ticketsToday > 0" class="raffle-detail__today">
                    +{{ plural(detail.counts.ticketsToday, 'ticket', 'tickets') }} hoy
                  </span>
                </span>
                <span class="raffle-detail__kpi">
                  <span class="raffle-eyebrow raffle-detail__kpi-key">Premios</span>
                  <span class="raffle-display raffle-detail__kpi-n">{{
                    detail.prizes.length
                  }}</span>
                  <span class="raffle-detail__kpi-label">premios</span>
                </span>
              </div>
            </div>
            <RaffleRulesCard :detail="detail" />
          </div>

          <RaffleListState :detail="detail" class="raffle-detail__list-state" />

          <RaffleLiveDayCard :raffle-id="detail.id" :status="detail.status" />

          <div class="raffle-detail__tabs" role="tablist" aria-label="Partes del sorteo">
            <button
              v-for="item in TABS"
              :key="item.id"
              type="button"
              role="tab"
              class="raffle-detail__tab"
              :aria-selected="tab === item.id"
              @click="tab = item.id"
            >
              {{ item.label }}
            </button>
          </div>

          <div class="raffle-detail__panel" role="tabpanel">
            <RafflePrizesTab v-if="tab === 'prizes'" :prizes="detail.prizes" />
            <RaffleParticipantsTab
              v-else
              v-model:search="search"
              v-model:group="group"
              :mode="detail.ticketMode"
              :include-gifted="detail.includeGifted"
              :groups="groups"
              :participants="participants"
              :total="participantsTotal"
              :searching="debouncedSearch.trim() !== ''"
              :status="participantsQuery.status.value"
              :error="participantsQuery.error.value"
              :refreshing="participantsQuery.isFetching.value"
              :has-more="participantsQuery.hasNextPage.value"
              :loading-more="participantsQuery.isFetchingNextPage.value"
              @more="participantsQuery.fetchNextPage()"
              @retry="participantsQuery.refetch()"
            />
          </div>
        </template>
      </LoadBoundary>
    </div>
  </RaffleArea>
</template>

<style scoped src="../styles/raffle-page.css" />
<style scoped src="./raffle-detail-view.css" />

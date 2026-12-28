<script setup lang="ts">
import { computed } from 'vue'
import { NInput, NSpin } from 'naive-ui'

import { LoadBoundary, TtSkeleton } from '@/shared/components/loading'
import { useInfiniteScrollTrigger } from '@/shared/composables/use-infinite-scroll-trigger'
import { buildWhatsAppUrl } from '@/shared/utils/whatsapp.utils'

import type { TicketMode } from '../../../types/raffle-enums'
import type {
  IRaffleParticipant,
  IRaffleTicketRangeItem,
} from '../../../types/responses/raffle-participants.response'
import type { IParticipantGroup } from '../../../utils/participant-groups.utils'
import { formatCount, fullName, plural } from '../../../utils/raffle-format.utils'

const props = defineProps<{
  mode: TicketMode
  includeGifted: boolean
  groups: IParticipantGroup[]
  participants: IRaffleParticipant[]
  total: number
  searching: boolean
  status: 'pending' | 'error' | 'success'
  error: unknown
  refreshing: boolean
  hasMore: boolean
  loadingMore: boolean
}>()

const emit = defineEmits<{
  more: []
  retry: []
}>()

const search = defineModel<string>('search', { required: true })
const group = defineModel<number>('group', { required: true })

// The next page is asked when the end of the list comes near the screen, as in the orders list.
const sentinel = useInfiniteScrollTrigger(() => emit('more'), {
  isBusy: computed(() => props.loadingMore),
  canLoadMore: computed(() => props.hasMore),
})

const hasGroups = computed(() => props.groups.length > 2)

const GROUP_INTRO: Record<TicketMode, string> = {
  per_person: 'Cada persona tiene un ticket.',
  per_order: 'Todas las personas tienen la misma cantidad de tickets.',
  per_photo: 'Todas las personas tienen la misma cantidad de tickets.',
}

const intro = computed(() =>
  hasGroups.value ? 'Toca un grupo para ver quiénes son.' : GROUP_INTRO[props.mode],
)

const footer = computed(() => {
  const count = props.searching
    ? plural(props.total, 'persona', 'personas')
    : `Mostrando ${formatCount(props.participants.length)} de ${plural(props.total, 'persona', 'personas')}`
  return props.includeGifted
    ? `${count}. Borde punteado: ticket de un pedido auspiciado.`
    : `${count}.`
})

const rangeLabel = (range: IRaffleTicketRangeItem) =>
  range.from === range.to ? `N.º ${range.from}` : `N.º ${range.from}–${range.to}`

const rangeTitle = (range: IRaffleTicketRangeItem) =>
  range.gifted ? 'De un pedido auspiciado' : 'De un pedido pagado'

const initial = (person: IRaffleParticipant) => person.firstName.trim().charAt(0).toUpperCase()
const whatsApp = (phone: string) => buildWhatsAppUrl(phone, '')
</script>

<template>
  <section class="raffle-participants">
    <div class="raffle-participants__head">
      <div class="raffle-participants__titles">
        <h2 class="raffle-participants__title">Participantes</h2>
        <p class="raffle-participants__subtitle">
          Una fila por persona, en el orden de sus tickets.
        </p>
      </div>
      <NInput
        v-model:value="search"
        clearable
        placeholder="Busca por nombre o número de ticket"
        :input-props="{ 'aria-label': 'Buscar participantes' }"
        class="raffle-participants__search"
      />
    </div>

    <div class="raffle-participants__groups">
      <p class="raffle-participants__intro">{{ intro }}</p>
      <div v-if="hasGroups" class="raffle-participants__chips" role="group" aria-label="Grupos">
        <button
          v-for="(item, index) in groups"
          :key="item.label"
          type="button"
          class="raffle-participants__chip"
          :aria-pressed="group === index"
          @click="group = index"
        >
          {{ item.label }} · {{ formatCount(item.people) }}
        </button>
      </div>
    </div>

    <LoadBoundary
      :status="status"
      :error="error"
      :refreshing="refreshing && !loadingMore"
      what="los participantes"
      @retry="emit('retry')"
    >
      <template #skeleton>
        <div class="raffle-participants__rows">
          <div v-for="n in 6" :key="n" class="raffle-participants__row">
            <TtSkeleton height="36px" radius="text" />
            <TtSkeleton height="20px" radius="text" />
            <TtSkeleton height="20px" radius="text" />
            <TtSkeleton height="20px" radius="text" />
            <TtSkeleton height="20px" radius="text" />
            <TtSkeleton height="20px" radius="text" />
          </div>
        </div>
      </template>

      <div class="raffle-participants__rows">
        <div class="raffle-participants__row raffle-participants__row--head">
          <span>Persona</span><span>De dónde es</span><span>Correo</span><span>Teléfono</span>
          <span>Tickets</span><span>Números</span>
        </div>
        <div v-for="person in participants" :key="person.userId" class="raffle-participants__row">
          <span class="raffle-participants__person">
            <span class="raffle-participants__avatar" aria-hidden="true">{{
              initial(person)
            }}</span>
            <span class="raffle-participants__who">
              <span class="raffle-participants__name">{{
                fullName(person.firstName, person.lastName)
              }}</span>
              <span class="raffle-participants__place-narrow">{{ person.place ?? '—' }}</span>
            </span>
            <span class="raffle-participants__count-narrow">
              <span class="raffle-participants__count">{{ person.ticketCount }}</span>
              <span class="raffle-participants__count-label">{{
                person.ticketCount === 1 ? 'ticket' : 'tickets'
              }}</span>
            </span>
          </span>
          <span class="raffle-participants__wide raffle-participants__cell">{{
            person.place ?? '—'
          }}</span>
          <span class="raffle-participants__wide raffle-participants__cell">
            <a
              v-if="person.email"
              :href="`mailto:${person.email}`"
              class="raffle-participants__cut"
            >
              {{ person.email }}
            </a>
            <span v-else>—</span>
          </span>
          <span class="raffle-participants__wide raffle-participants__cell">
            <a v-if="person.phone" :href="whatsApp(person.phone)" target="_blank" rel="noopener">
              {{ person.phone }}
            </a>
            <span v-else>—</span>
          </span>
          <span class="raffle-participants__wide raffle-participants__count">{{
            person.ticketCount
          }}</span>
          <span class="raffle-participants__numbers">
            <span
              v-for="range in person.ranges"
              :key="range.from"
              class="raffle-participants__number"
              :data-gifted="range.gifted"
              :title="rangeTitle(range)"
            >
              {{ rangeLabel(range) }}
            </span>
          </span>
          <span class="raffle-participants__contact-narrow">
            <a
              v-if="person.phone"
              class="raffle-participants__pill"
              :href="whatsApp(person.phone)"
              target="_blank"
              rel="noopener"
            >
              WhatsApp
            </a>
            <a
              v-if="person.email"
              class="raffle-participants__pill"
              :href="`mailto:${person.email}`"
            >
              Correo
            </a>
          </span>
        </div>
        <div ref="sentinel" class="raffle-participants__sentinel" aria-hidden="true" />
      </div>
    </LoadBoundary>

    <div class="raffle-participants__foot">
      <span class="raffle-participants__footer">{{ footer }}</span>
      <span v-if="loadingMore" class="raffle-participants__loading" role="status">
        <NSpin :size="18" /> Cargando más...
      </span>
    </div>
  </section>
</template>

<style scoped src="./raffle-participants-tab.css" />

<script setup lang="ts">
import { computed, ref } from 'vue'
import { NDatePicker } from 'naive-ui'

import { RULE_LINE, TICKET_MODE_LABEL, TICKET_MODES } from '../../../constants/raffle-copy'
import type { RaffleForm } from '../../../composables/use-raffle-form'
import type { IModeCount, TicketMode } from '../../../types/raffle-enums'
import type { IRafflePreview } from '../../../types/responses/raffle-preview.response'
import { formatRaffleDayRange, plural } from '../../../utils/raffle-format.utils'
import InfoToggle from '../InfoToggle/InfoToggle.vue'

const props = withDefaults(
  defineProps<{
    form: RaffleForm
    preview?: IRafflePreview
    headingLevel?: 1 | 2
  }>(),
  { headingLevel: 1, preview: undefined },
)

const state = props.form.state

const ZERO: IModeCount = { tickets: 0, people: 0 }

/** With «Elegir eventos» and nothing chosen nobody enters, whatever the preview counted. */
function countOf(mode: TicketMode): IModeCount | null {
  if (props.form.noEventChosen.value) return ZERO
  return props.preview?.modes[mode] ?? null
}

const current = computed(() => countOf(state.ticketMode))

const eventSearch = ref('')

const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

const events = computed(() => {
  const query = fold(eventSearch.value.trim())
  return (props.preview?.events ?? [])
    .filter((event) => !query || fold(event.name).includes(query))
    .map((event) => ({
      ...event,
      on: state.eventIds.includes(event.id),
      meta: [formatRaffleDayRange(event.startDate, event.endDate), event.place]
        .filter(Boolean)
        .join(' · '),
    }))
})

const chosenCount = computed(() =>
  state.eventIds.length === 1 ? '1 evento elegido' : `${state.eventIds.length} eventos elegidos`,
)

function toggleEvent(id: string): void {
  state.eventIds = state.eventIds.includes(id)
    ? state.eventIds.filter((eventId) => eventId !== id)
    : [...state.eventIds, id]
}

const countLabel = (count: IModeCount | null) =>
  count ? plural(count.tickets, 'ticket', 'tickets') : '— tickets'
</script>

<template>
  <div class="rf-section">
    <div class="rf-head">
      <component :is="`h${headingLevel}`" class="rf-title">Quién participa</component>
      <p class="rf-subtitle">Los tickets salen de los pedidos de la plataforma.</p>
    </div>

    <div class="raffle-participation__period">
      <label class="rf-field raffle-participation__date">
        Pedidos pagados desde
        <NDatePicker
          v-model:formatted-value="state.paidFrom"
          type="date"
          value-format="yyyy-MM-dd"
          format="d MMM yyyy"
          :input-props="{ 'aria-label': 'Pedidos pagados desde' }"
        />
      </label>
      <label class="rf-field raffle-participation__date">
        Hasta
        <NDatePicker
          v-model:formatted-value="state.paidTo"
          type="date"
          value-format="yyyy-MM-dd"
          format="d MMM yyyy"
          :input-props="{ 'aria-label': 'Hasta' }"
        />
      </label>
    </div>

    <div class="raffle-participation__group">
      <span class="rf-label-row">Eventos</span>
      <div class="raffle-participation__choices">
        <label class="rf-choice" :data-on="state.allEvents">
          <input
            v-model="state.allEvents"
            type="radio"
            name="raffle-events"
            class="rf-radio"
            :value="true"
          />
          Todos los eventos
        </label>
        <label class="rf-choice" :data-on="!state.allEvents">
          <input
            v-model="state.allEvents"
            type="radio"
            name="raffle-events"
            class="rf-radio"
            :value="false"
          />
          Elegir eventos
        </label>
      </div>
      <div v-if="!state.allEvents" class="raffle-participation__events">
        <input
          v-model="eventSearch"
          class="raffle-participation__search"
          placeholder="Busca un evento"
          aria-label="Buscar eventos"
        />
        <label
          v-for="event in events"
          :key="event.id"
          class="raffle-participation__event"
          :data-on="event.on"
        >
          <input
            type="checkbox"
            class="rf-check raffle-participation__event-check"
            :checked="event.on"
            @change="toggleEvent(event.id)"
          />
          <span class="raffle-participation__event-text">
            <span class="raffle-participation__event-name">{{ event.name }}</span>
            <span class="raffle-participation__event-meta">{{ event.meta }}</span>
          </span>
          <span class="raffle-participation__event-orders">
            {{ plural(event.orders, 'pedido', 'pedidos') }}
          </span>
        </label>
        <span class="raffle-participation__event-count">{{ chosenCount }}</span>
      </div>
    </div>

    <div class="rf-label-row">
      <label class="raffle-participation__gifted">
        <input v-model="state.includeGifted" type="checkbox" class="rf-check" />
        Incluir pedidos auspiciados
      </label>
      <InfoToggle label="Qué significa incluir pedidos auspiciados">
        <p><b>Marcado:</b> los pedidos auspiciados también dan ticket.</p>
        <p><b>Desmarcado:</b> solo cuentan los pedidos que la persona pagó.</p>
      </InfoToggle>
    </div>

    <div class="raffle-participation__group">
      <div class="rf-label-row">
        <span>Cuántos tickets tiene cada persona</span>
        <InfoToggle label="Qué significa cuántos tickets tiene cada persona">
          <p>
            <b>Uno por persona:</b> todos tienen la misma opción y cada persona gana como máximo un
            premio.
          </p>
          <p><b>Uno por pedido:</b> quien compró en tres eventos tiene tres tickets.</p>
          <p><b>Uno por foto:</b> quien compró doce fotos tiene doce tickets.</p>
          <p>
            Con uno por pedido o por foto, quien gana sigue en la ruleta con sus otros tickets y
            puede ganar otro premio.
          </p>
        </InfoToggle>
      </div>
      <div class="raffle-participation__choices">
        <label
          v-for="mode in TICKET_MODES"
          :key="mode"
          class="rf-choice raffle-participation__mode"
          :data-on="state.ticketMode === mode"
        >
          <span class="raffle-participation__mode-label">
            <input
              v-model="state.ticketMode"
              type="radio"
              name="raffle-ticket-mode"
              class="rf-radio"
              :value="mode"
            />
            {{ TICKET_MODE_LABEL[mode] }}
          </span>
          <span class="raffle-participation__mode-count">{{ countLabel(countOf(mode)) }}</span>
        </label>
      </div>
      <span class="raffle-participation__rule">{{ RULE_LINE[state.ticketMode] }}</span>
    </div>

    <div class="raffle-participation__total">
      <span class="raffle-participation__total-text">
        Entran
        <b>{{ current ? plural(current.tickets, 'ticket', 'tickets') : '— tickets' }}</b>
        de
        <b>{{ current ? plural(current.people, 'persona', 'personas') : '— personas' }}</b>
      </span>
      <InfoToggle label="Cómo se numeran los tickets" align="end">
        <p>El número sigue el orden de pago: el ticket 1 es el primer pedido pagado del periodo.</p>
        <p>
          Hasta el directo la lista se actualiza sola; con el primer giro en vivo los números quedan
          fijos.
        </p>
      </InfoToggle>
    </div>
  </div>
</template>

<style scoped src="../../styles/raffle-fields.css" />
<style scoped src="./raffle-participation-fields.css" />

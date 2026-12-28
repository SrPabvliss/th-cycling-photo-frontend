<script setup lang="ts">
import { computed } from 'vue'

import { TICKET_MODE_LABEL } from '../../../constants/raffle-copy'
import type { IRaffleDetail } from '../../../types/responses/raffle-detail.response'
import { formatRaffleDayRange, plural } from '../../../utils/raffle-format.utils'
import { responseRulesBreakdown } from '../../../utils/response-clock.utils'
import InfoToggle from '../InfoToggle/InfoToggle.vue'

const props = defineProps<{
  detail: IRaffleDetail
}>()

const origin = computed(() => {
  const { detail } = props
  const events = detail.allEvents
    ? `Todos (${detail.events.length})`
    : detail.events.length === 1
      ? (detail.events[0]?.name ?? '')
      : `${detail.events.length} elegidos`
  return [
    { key: 'Pedidos pagados', value: formatRaffleDayRange(detail.paidFrom, detail.paidTo) },
    { key: 'Eventos', value: events },
    { key: 'Auspiciados', value: detail.includeGifted ? 'Cuentan' : 'No cuentan' },
    { key: 'Tickets', value: TICKET_MODE_LABEL[detail.ticketMode] },
  ]
})

const response = computed(() => responseRulesBreakdown(props.detail.response))
</script>

<template>
  <div class="raffle-rules">
    <section class="raffle-rules__block">
      <div class="raffle-rules__head">
        <h2 class="raffle-rules__heading">De dónde salen los tickets</h2>
        <InfoToggle label="Cómo se cuentan los eventos">
          <p>
            <b>Todos los eventos:</b> entra cualquier evento con pedidos pagados en el periodo,
            también los que se publiquen después de crear el sorteo.
          </p>
          <p>
            <b>Eventos elegidos:</b> solo cuentan los pedidos de esos eventos. Un evento nuevo no
            entra solo; hay que editar el sorteo y marcarlo.
          </p>
        </InfoToggle>
      </div>
      <dl class="raffle-rules__rows">
        <div v-for="row in origin" :key="row.key" class="raffle-rules__row">
          <dt>{{ row.key }}</dt>
          <dd>{{ row.value }}</dd>
        </div>
        <div class="raffle-rules__row raffle-rules__row--total">
          <dt>Entran</dt>
          <dd>{{ plural(detail.counts.tickets, 'ticket', 'tickets') }}</dd>
        </div>
      </dl>
      <div v-if="!detail.allEvents && detail.events.length" class="raffle-rules__events">
        <span v-for="event in detail.events" :key="event.id" class="raffle-rules__event">
          <b>{{ event.name }}</b> · {{ plural(event.orders, 'pedido', 'pedidos') }}
        </span>
      </div>
    </section>

    <section class="raffle-rules__block">
      <div class="raffle-rules__head">
        <h2 class="raffle-rules__heading">Si un ganador no responde</h2>
      </div>
      <p class="raffle-rules__title">{{ response.title }}</p>
      <dl class="raffle-rules__rows">
        <div v-for="row in response.rows" :key="row.key" class="raffle-rules__row">
          <dt>{{ row.key }}</dt>
          <dd>{{ row.value }}</dd>
        </div>
      </dl>
    </section>
  </div>
</template>

<style scoped src="./raffle-rules-card.css" />

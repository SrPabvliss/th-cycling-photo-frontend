<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { NButton } from 'naive-ui'

import { LoadBoundary, TtSkeleton } from '@/shared/components/loading'

import {
  KIND_LABEL,
  TICKET_MODE_LABEL,
  VOID_REASON_LABEL,
  WINNING_PHOTO_RULE,
} from '../../constants/raffle-copy'
import { useRaffleRecordQuery } from '../../composables/queries/use-raffle-record'
import { RAFFLE_PATHS } from '../../routes'
import type { IRaffleRecord } from '../../types/responses/raffle-record.response'
import {
  formatCount,
  formatRaffleDate,
  formatRaffleDateTime,
  formatRafflePeriod,
  formatRaffleTime,
  fullName,
} from '../../utils/raffle-format.utils'
import { responseRulesSummary } from '../../utils/response-clock.utils'
import RaffleArea from '../components/RaffleArea/RaffleArea.vue'

// The record of the raffle, made to be printed or saved as PDF from the browser's print dialog.
// Never contact data: the server does not send it here.
const route = useRoute()
const id = computed(() => String(route.params.id ?? ''))
const { data: record, status, error, isFetching, refetch } = useRaffleRecordQuery(id)

const generatedAt = formatRaffleDateTime(new Date())

type RecordRound = IRaffleRecord['rounds'][number]

function rules(r: IRaffleRecord['raffle']): { key: string; value: string }[] {
  return [
    { key: 'Directo', value: formatRaffleDateTime(r.scheduledAt) },
    { key: 'Pedidos pagados', value: formatRafflePeriod(r.paidFrom, r.paidTo) },
    { key: 'Eventos', value: r.allEvents ? 'Todos los eventos' : r.eventNames.join(' · ') || '—' },
    { key: 'Pedidos auspiciados', value: r.includeGifted ? 'Cuentan' : 'No cuentan' },
    { key: 'Tickets', value: TICKET_MODE_LABEL[r.ticketMode] },
    { key: 'Foto ganadora', value: WINNING_PHOTO_RULE[r.ticketMode] },
    { key: 'Si no responde', value: responseRulesSummary(r.response) },
    {
      key: 'Lista',
      value: r.frozenAt
        ? `Quedó fija el ${formatRaffleDateTime(r.frozenAt)}, con el primer giro en vivo.`
        : 'La lista nunca se fijó.',
    },
    { key: 'Cierre', value: r.closedAt ? formatRaffleDateTime(r.closedAt) : 'Todavía abierto' },
  ]
}

function voidText(round: RecordRound): string {
  if (!round.voidedAt) return '—'
  const reason = round.voidReason ? VOID_REASON_LABEL[round.voidReason] : ''
  return `Anulada: ${reason}${round.voidNote ? ` — ${round.voidNote}` : ''}`
}

function kindText(round: RecordRound): string {
  if (round.kind !== 'alternate') return KIND_LABEL[round.kind]
  return round.alternateRank
    ? `${KIND_LABEL.alternate} ${round.alternateRank}`
    : KIND_LABEL.alternate
}

/** «no respondió» for a released holder; the hour of the answer when someone marked it. */
function answerText(round: RecordRound): string {
  if (round.releasedAt) return `No respondió · ${formatRaffleTime(round.releasedAt)}`
  if (round.respondedAt) return `Respondió · ${formatRaffleDateTime(round.respondedAt)}`
  return '—'
}

function prizeText(round: RecordRound): string {
  return round.prizePosition ? `${round.prizePosition} · ${round.prizeName ?? ''}` : '—'
}

function print() {
  window.print()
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
        what="el acta"
        @retry="refetch()"
      >
        <template #skeleton>
          <div class="raffle-record__skeleton">
            <TtSkeleton height="34px" width="360px" radius="text" />
            <TtSkeleton height="320px" radius="l" />
          </div>
        </template>

        <template v-if="record">
          <div class="raffle-record__toolbar">
            <RouterLink :to="RAFFLE_PATHS.detail(id)" class="raffle-back"
              >‹ {{ record.raffle.name }}</RouterLink
            >
            <NButton type="primary" @click="print">Descargar acta (PDF)</NButton>
          </div>

          <article class="raffle-record raffle-card">
            <header class="raffle-record__head">
              <h1 class="raffle-record__title">Acta del sorteo · {{ record.raffle.name }}</h1>
              <span class="raffle-record__muted"
                >Generada el {{ generatedAt }} (hora de Ecuador)</span
              >
            </header>

            <section class="raffle-record__section">
              <h2 class="raffle-record__h2">Reglas</h2>
              <dl class="raffle-record__rules">
                <div v-for="rule in rules(record.raffle)" :key="rule.key">
                  <dt>{{ rule.key }}</dt>
                  <dd>{{ rule.value }}</dd>
                </div>
              </dl>
            </section>

            <section class="raffle-record__section">
              <h2 class="raffle-record__h2">Ganadores</h2>
              <p v-if="!record.winners.length" class="raffle-record__muted">
                Sin ganadores en vivo.
              </p>
              <div v-else class="raffle-record__scroll">
                <table class="raffle-record__table">
                  <thead>
                    <tr>
                      <th>Premio</th>
                      <th>Ticket</th>
                      <th>Persona</th>
                      <th>Lugar</th>
                      <th>Foto ganadora</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="w in record.winners" :key="w.prizePosition">
                      <td>{{ w.prizePosition }} · {{ w.prizeName }}</td>
                      <td class="raffle-record__num">{{ w.ticketNumber }}</td>
                      <td>
                        {{ fullName(w.firstName, w.lastName)
                        }}<template v-if="w.isAlternate"> · suplente</template>
                      </td>
                      <td>{{ w.place ?? '—' }}</td>
                      <td>{{ w.photoFilename ?? '—' }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section class="raffle-record__section">
              <h2 class="raffle-record__h2">Vueltas en vivo</h2>
              <p v-if="!record.rounds.length" class="raffle-record__muted">Sin giros en vivo.</p>
              <div v-else class="raffle-record__scroll">
                <table class="raffle-record__table">
                  <thead>
                    <tr>
                      <th>Hora</th>
                      <th>Vuelta</th>
                      <th>Tipo</th>
                      <th>Premio</th>
                      <th>Ticket</th>
                      <th>Persona</th>
                      <th>Foto</th>
                      <th>Respuesta</th>
                      <th>Anulada</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="round in record.rounds"
                      :key="round.seq"
                      :data-voided="!!round.voidedAt"
                    >
                      <td>{{ formatRaffleTime(round.createdAt) }}</td>
                      <td class="raffle-record__num">{{ round.seq }}</td>
                      <td>{{ kindText(round) }}</td>
                      <td>{{ prizeText(round) }}</td>
                      <td class="raffle-record__num">{{ round.ticketNumber }}</td>
                      <td>{{ fullName(round.firstName, round.lastName) }}</td>
                      <td>{{ round.photoFilename ?? '—' }}</td>
                      <td>{{ answerText(round) }}</td>
                      <td>{{ voidText(round) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section class="raffle-record__section">
              <h2 class="raffle-record__h2">Lista de tickets</h2>
              <p v-if="!record.tickets.length" class="raffle-record__muted">
                La lista nunca se fijó: no hubo giros en vivo.
              </p>
              <template v-else>
                <span class="raffle-record__muted"
                  >{{ formatCount(record.tickets.length) }} tickets, en orden de pago.</span
                >
                <div class="raffle-record__scroll">
                  <table class="raffle-record__table">
                    <thead>
                      <tr>
                        <th>N.º</th>
                        <th>Nombre</th>
                        <th>Lugar</th>
                        <th>Evento</th>
                        <th>Fecha de pago</th>
                        <th>Auspiciado</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="t in record.tickets" :key="t.number">
                        <td class="raffle-record__num">{{ t.number }}</td>
                        <td>{{ fullName(t.firstName, t.lastName) }}</td>
                        <td>{{ t.place ?? '—' }}</td>
                        <td>{{ t.eventName }}</td>
                        <td>{{ formatRaffleDate(t.effectiveAt) }}</td>
                        <td>{{ t.gifted ? 'Sí' : 'No' }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </template>
            </section>
          </article>
        </template>
      </LoadBoundary>
    </div>
  </RaffleArea>
</template>

<style scoped src="../styles/raffle-page.css" />
<style scoped src="./raffle-record-view.css" />
<style src="./raffle-record-print.css" />

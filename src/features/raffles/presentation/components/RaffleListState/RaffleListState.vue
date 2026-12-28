<script setup lang="ts">
import { computed } from 'vue'

import type { ListState } from '../../../types/raffle-enums'
import type { IRaffleDetail } from '../../../types/responses/raffle-detail.response'
import { formatRaffleDayMonth, formatRaffleTime } from '../../../utils/raffle-format.utils'
import InfoToggle from '../InfoToggle/InfoToggle.vue'

const props = defineProps<{
  detail: IRaffleDetail
}>()

const LIST_STATE: Record<ListState, (detail: IRaffleDetail) => { title: string; text: string }> = {
  updating: (detail) => ({
    title: 'Se actualiza sola.',
    text: `Las compras pagadas hasta el ${formatRaffleDayMonth(detail.paidTo)} entran sin que hagas nada. Revisada hoy, ${formatRaffleTime(detail.checkedAt)}.`,
  }),
  complete: (detail) => ({
    title: 'Lista completa.',
    text: `El periodo terminó el ${formatRaffleDayMonth(detail.paidTo)}; ya no entran compras nuevas. Se fija con el primer giro en vivo.`,
  }),
  frozen: (detail) => ({
    title: 'Lista fija.',
    text: detail.frozenAt
      ? `Quedó fija con el primer giro en vivo, el ${formatRaffleDayMonth(detail.frozenAt)} a las ${formatRaffleTime(detail.frozenAt)}. Si después se anula un pedido, el sorteo no cambia.`
      : 'Quedó fija con el primer giro en vivo. Si después se anula un pedido, el sorteo no cambia.',
  }),
}

const listState = computed(() => LIST_STATE[props.detail.listState](props.detail))
</script>

<template>
  <div class="raffle-list-state">
    <span class="raffle-list-state__dot" :data-state="detail.listState" aria-hidden="true" />
    <span class="raffle-list-state__text">
      <b class="raffle-list-state__title">{{ listState.title }}</b> {{ listState.text }}
    </span>
    <InfoToggle label="Cómo se actualiza la lista" align="end">
      <p>
        Antes del directo no tienes que hacer nada: cada vez que abres el sorteo ves la lista al
        día.
      </p>
      <p>Si se paga un pedido dentro del periodo, entra. Si se anula uno, sale.</p>
      <p>
        Los ensayos no la cambian. Con el primer giro en vivo la lista y sus números quedan fijos.
      </p>
    </InfoToggle>
  </div>
</template>

<style scoped src="./raffle-list-state.css" />

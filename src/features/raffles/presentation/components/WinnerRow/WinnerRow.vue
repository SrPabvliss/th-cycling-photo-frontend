<script setup lang="ts">
import { computed } from 'vue'

import { PRIZE_STATUS_LABEL } from '../../../constants/raffle-copy'
import type { IRaffleWinner } from '../../../types/responses/raffle-winners.response'
import { fullName } from '../../../utils/raffle-format.utils'
import { statusSuffix, winnerRowLine } from '../../../utils/winner-response.utils'

const props = defineProps<{
  row: IRaffleWinner
  selected: boolean
  /** The server's time, for «quedan N h». */
  nowMs: number
}>()

defineEmits<{ pick: [] }>()

const winner = computed(() => props.row.winner)
const where = computed(() => winnerRowLine(props.row))
const chip = computed(
  () => `${PRIZE_STATUS_LABEL[props.row.prize.status]}${statusSuffix(props.row, props.nowMs)}`,
)
</script>

<template>
  <button
    v-if="winner"
    type="button"
    class="winner-row"
    :aria-pressed="selected"
    :data-selected="selected"
    @click="$emit('pick')"
  >
    <span class="winner-row__photo">
      <img v-if="row.prize.photoUrl" :src="row.prize.photoUrl" alt="" loading="lazy" />
      <span v-else>Foto</span>
    </span>
    <span class="winner-row__text">
      <span class="winner-row__prize">Premio {{ row.prize.position }} · {{ row.prize.name }}</span>
      <span class="winner-row__name">{{ fullName(winner.firstName, winner.lastName) }}</span>
      <span class="winner-row__where">{{ where }}</span>
      <span
        class="prize-status winner-row__chip winner-row__chip--under"
        :data-status="row.prize.status"
      >
        {{ chip }}
      </span>
    </span>
    <span
      class="prize-status winner-row__chip winner-row__chip--side"
      :data-status="row.prize.status"
    >
      {{ chip }}
    </span>
    <svg
      class="winner-row__chevron"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.2"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <path d="M9 5l7 7-7 7" />
    </svg>
  </button>
  <div v-else class="winner-row winner-row--empty">
    <span class="winner-row__photo">
      <img v-if="row.prize.photoUrl" :src="row.prize.photoUrl" alt="" loading="lazy" />
      <span v-else>Foto</span>
    </span>
    <span class="winner-row__text">
      <span class="winner-row__prize">Premio {{ row.prize.position }} · {{ row.prize.name }}</span>
      <span class="winner-row__pending">{{
        row.released.length ? 'Nadie respondió' : 'Por sortear'
      }}</span>
    </span>
  </div>
</template>

<style scoped src="../../styles/prize-status.css" />
<style scoped src="./winner-row.css" />

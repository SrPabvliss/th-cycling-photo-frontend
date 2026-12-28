<script setup lang="ts">
import { computed } from 'vue'

import type { IWaitingHolder } from '../../../composables/use-live-director'
import type { IRaffleLivePrizeItem } from '../../../types/responses/raffle-live.response'
import { fullName } from '../../../utils/raffle-format.utils'
import ResponseBar from '../ResponseBar/ResponseBar.vue'

const props = withDefaults(
  defineProps<{
    prizes: IRaffleLivePrizeItem[]
    /** Holders with the response clock on or run out (board NR-EsperaA). */
    waiting?: IWaitingHolder[]
  }>(),
  { waiting: () => [] },
)

const cells = computed(() =>
  props.prizes.map((prize) => {
    const wait = props.waiting.find((w) => w.prize.id === prize.id) ?? null
    return {
      id: prize.id,
      name: prize.name,
      who: prize.winner ? fullName(prize.winner.firstName, prize.winner.lastName) : 'Por sortear',
      won: !!prize.winner,
      wait,
    }
  }),
)
</script>

<template>
  <div class="live-winners-strip" aria-label="Ganadores">
    <div
      v-for="cell in cells"
      :key="cell.id"
      class="live-winners-strip__cell"
      :data-waiting="!!cell.wait"
    >
      <span class="live-winners-strip__prize">{{ cell.name }}</span>
      <template v-if="cell.wait">
        <span class="live-winners-strip__wait-row">
          <span class="live-winners-strip__who">{{ cell.who }}</span>
          <span class="live-winners-strip__clock" role="timer">
            {{
              cell.wait.status.state === 'expired' ? 'Sin respuesta' : cell.wait.status.clock?.label
            }}
          </span>
        </span>
        <ResponseBar :left="cell.wait.status.clock?.left ?? 0" size="s" />
      </template>
      <span v-else class="live-winners-strip__who" :data-won="cell.won">{{ cell.who }}</span>
    </div>
  </div>
</template>

<style scoped src="./live-winners-strip.css" />

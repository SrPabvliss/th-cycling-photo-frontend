<script setup lang="ts">
import { computed } from 'vue'

import helmetUrl from '@/assets/brand/helmet-dark.svg'

import {
  WHEEL_RADIUS,
  labelledTickets,
  sliceCenterAngle,
  slicePath,
  sliceStates,
  type SliceState,
} from '../../../utils/wheel-geometry.utils'

const props = defineProps<{
  total: number
  /** Numbers still on the wheel. */
  pool: number[]
  /** The ticket that just came out, drawn gold. */
  hit: number | null
  /** Clockwise degrees of the slices under the fixed pointer. */
  rotation: number
}>()

const SLICE_FILL = ['#143456', '#1b4572']
const GONE_FILL = '#0a1e34'
const HIT_FILL = '#f3ca7b'
const LABEL_FILL: Record<SliceState, string> = { on: '#d6e4f2', gone: '#335a86', hit: '#0a1e34' }

// Paths hang on the size of the list only; the states recompute when the pool or the hit change.
const paths = computed(() =>
  Array.from({ length: props.total }, (_, i) => slicePath(i, props.total, WHEEL_RADIUS)),
)
const labels = computed(() =>
  labelledTickets(props.total).map((n) => ({
    n,
    transform: `rotate(${sliceCenterAngle(n - 1, props.total).toFixed(2)}) translate(0 ${(-0.915 * WHEEL_RADIUS).toFixed(1)})`,
  })),
)
const states = computed(() => sliceStates(props.total, props.pool, props.hit))

function fillOf(index: number): string {
  const state = states.value[index]
  if (state === 'hit') return HIT_FILL
  if (state === 'gone') return GONE_FILL
  return SLICE_FILL[index % 2]!
}

const transform = computed(() => `rotate(${props.rotation.toFixed(3)})`)
</script>

<template>
  <svg class="raffle-wheel" viewBox="-270 -270 540 540" role="img" aria-label="Ruleta">
    <g :transform="transform">
      <g v-memo="[paths, states]">
        <path
          v-for="(d, i) in paths"
          :key="i"
          class="raffle-wheel__slice"
          :d="d"
          :fill="fillOf(i)"
          :data-state="states[i]"
        />
        <text
          v-for="label in labels"
          :key="`l${label.n}`"
          class="raffle-wheel__label"
          :transform="label.transform"
          text-anchor="middle"
          :fill="LABEL_FILL[states[label.n - 1] ?? 'on']"
        >
          {{ label.n }}
        </text>
      </g>
      <circle :r="WHEEL_RADIUS" fill="none" stroke="#78b6f0" stroke-width="3" />
    </g>
    <circle r="74" fill="#0a1e34" stroke="#78b6f0" stroke-width="3" />
    <image :href="helmetUrl" x="-42" y="-42" width="84" height="84" />
    <polygon
      class="raffle-wheel__pointer"
      points="-16,-270 16,-270 0,-234"
      fill="#f3ca7b"
      stroke="#0a1e34"
      stroke-width="2"
    />
  </svg>
</template>

<style scoped src="./raffle-wheel.css" />

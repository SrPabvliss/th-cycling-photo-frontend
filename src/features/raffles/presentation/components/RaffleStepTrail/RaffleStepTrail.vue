<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  step: number
  total: number
}>()

// A mountain trail that climbs to a finish flag; the marker sits on the current step.
const PROFILE = [12, 16, 19, 24, 27, 31]
const round = (n: number) => Math.round(n * 100) / 100

function slope(t: number): number {
  const at = t * 5
  const i = Math.min(Math.floor(at), 4)
  return round(PROFILE[i]! + (PROFILE[i + 1]! - PROFILE[i]!) * (at - i))
}

const trail = computed(() => {
  const total = Math.max(2, props.total)
  const step = Math.min(Math.max(1, props.step), total)
  const points: [number, number][] = []
  for (let k = 0; k < total; k++) {
    const t = k / (total - 1)
    points.push([round(20 + 360 * t), slope(t)])
  }
  const lengths = [0]
  for (let k = 1; k < total; k++) {
    const [x0, y0] = points[k - 1]!
    const [x1, y1] = points[k]!
    lengths.push(round(lengths[k - 1]! + Math.hypot(x1 - x0, y1 - y0)))
  }
  const line = 'M' + points.map(([x, y]) => `${x} ${y}`).join(' L')
  const [cx, cy] = points[step - 1]!
  const [fx, fy] = points[total - 1]!
  return {
    line,
    ground: `${line} L380 38 L20 38 Z`,
    dash: `${lengths[step - 1]} 400`,
    dots: points.map(([x, y], k) => ({ x, y, done: k + 1 <= step })),
    marker: `translate(${cx}px, ${cy}px)`,
    staff: `M${fx} ${fy - 6} V${fy - 26}`,
    fx,
    clothY: fy - 26,
  }
})

const caption = computed(() => `Paso ${props.step} de ${props.total}`)
</script>

<template>
  <div class="raffle-step-trail" role="group" :aria-label="caption">
    <svg viewBox="0 0 400 40" fill="none" aria-hidden="true" class="raffle-step-trail__svg">
      <path :d="trail.ground" class="raffle-step-trail__ground" />
      <path :d="trail.line" class="raffle-step-trail__line" />
      <path
        :d="trail.line"
        class="raffle-step-trail__done"
        :style="{ strokeDasharray: trail.dash }"
      />
      <circle
        v-for="(dot, k) in trail.dots"
        :key="k"
        :cx="dot.x"
        :cy="dot.y"
        r="4.5"
        stroke-width="1.6"
        class="raffle-step-trail__dot"
        :data-done="dot.done"
      />
      <g class="raffle-step-trail__marker" :style="{ transform: trail.marker }">
        <circle r="8" class="raffle-step-trail__marker-outer" />
        <circle r="3" class="raffle-step-trail__marker-inner" />
      </g>
      <path :d="trail.staff" class="raffle-step-trail__staff" />
      <rect
        :x="trail.fx"
        :y="trail.clothY"
        width="15"
        height="10"
        class="raffle-step-trail__cloth"
      />
      <rect :x="trail.fx" :y="trail.clothY" width="5" height="5" class="raffle-step-trail__check" />
      <rect
        :x="trail.fx + 10"
        :y="trail.clothY"
        width="5"
        height="5"
        class="raffle-step-trail__check"
      />
      <rect
        :x="trail.fx + 5"
        :y="trail.clothY + 5"
        width="5"
        height="5"
        class="raffle-step-trail__check"
      />
    </svg>
    <p class="raffle-step-trail__caption">{{ caption }}</p>
  </div>
</template>

<style scoped src="./raffle-step-trail.css" />

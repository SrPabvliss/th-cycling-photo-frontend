import { computed, onScopeDispose, ref, type Ref } from 'vue'
import { usePreferredReducedMotion } from '@vueuse/core'

import {
  SPIN_MS,
  easeOutQuart,
  restingRotation,
  ticketUnderPointer,
  wheelTargetRotation,
} from '../../../utils/wheel-geometry.utils'

/** A random number in [-1, 1] from the browser's crypto, so where the pointer rests looks natural. */
function randomJitter(): number {
  const value = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0
  return (value / 0xffffffff) * 2 - 1
}

/**
 * Turns the wheel to a ticket the server already picked: five full turns and a soft stop
 * (ease-out quart over `SPIN_MS`). With «reduce motion» it jumps straight to the ticket.
 */
export function useWheelSpin(total: Ref<number>) {
  const rotation = ref(0)
  const reducedMotion = usePreferredReducedMotion()
  const underPointer = computed(() => ticketUnderPointer(rotation.value, Math.max(1, total.value)))

  let frame = 0
  let settle: (() => void) | null = null

  function stop() {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    settle?.()
    settle = null
  }

  function jumpTo(ticketNumber: number) {
    stop()
    rotation.value = restingRotation(ticketNumber, Math.max(1, total.value))
  }

  function spinTo(ticketNumber: number): Promise<void> {
    stop()
    if (reducedMotion.value === 'reduce') {
      jumpTo(ticketNumber)
      return Promise.resolve()
    }
    const from = rotation.value
    const to = wheelTargetRotation(from, ticketNumber, Math.max(1, total.value), randomJitter())
    return new Promise<void>((resolve) => {
      settle = resolve
      const start = performance.now()
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / SPIN_MS)
        rotation.value = from + (to - from) * easeOutQuart(t)
        if (t < 1) {
          frame = requestAnimationFrame(step)
        } else {
          frame = 0
          settle = null
          resolve()
        }
      }
      frame = requestAnimationFrame(step)
    })
  }

  onScopeDispose(stop)

  return { rotation, underPointer, spinTo, jumpTo }
}

export type WheelSpin = ReturnType<typeof useWheelSpin>

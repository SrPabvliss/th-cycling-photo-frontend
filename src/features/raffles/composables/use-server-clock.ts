import { onScopeDispose, ref, type Ref } from 'vue'

import { serverNow } from '../utils/response-clock.utils'

/**
 * The server's time, read again every `everyMs`: this device's clock moved by the offset of the
 * last read. The response clocks count with it, never with the device clock alone.
 */
export function useServerClock(offsetMs: Ref<number>, everyMs = 1000) {
  const now = ref(serverNow(Date.now(), offsetMs.value))
  const tick = () => {
    now.value = serverNow(Date.now(), offsetMs.value)
  }
  const timer = setInterval(tick, everyMs)
  onScopeDispose(() => clearInterval(timer))
  return { now, tick }
}

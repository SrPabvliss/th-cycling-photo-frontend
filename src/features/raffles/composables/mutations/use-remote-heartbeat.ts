import { ref, watch, type Ref } from 'vue'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'
import { useVisiblePolling } from '@/shared/composables/use-visible-polling'

export const HEARTBEAT_MS = 5000

/**
 * The control page says «I am here» every 5 s while it is visible. The screen counts the control
 * as gone 12 s after the last one and brings its own buttons back.
 */
export function useRemoteHeartbeat(id: Ref<string>, active: Readonly<Ref<boolean>>) {
  const ok = ref<boolean | null>(null)

  async function beat() {
    if (!id.value) return
    try {
      await httpClient.post(API_ROUTES.RAFFLES.HEARTBEAT(id.value), {}, { silent: true })
      ok.value = true
    } catch {
      ok.value = false
    }
  }

  useVisiblePolling(active, HEARTBEAT_MS, beat)
  // The first one goes out at once, so the screen sees the control without a 5 s wait.
  watch(active, (on) => on && void beat(), { immediate: true })

  return { ok, beat }
}

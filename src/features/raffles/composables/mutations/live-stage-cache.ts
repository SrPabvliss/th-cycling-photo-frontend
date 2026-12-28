import type { Ref } from 'vue'
import { useQueryClient } from '@tanstack/vue-query'

import { RAFFLE_QUERY_KEYS } from '../../constants/query-keys'
import type { ILiveStage } from '../../types/raffle-enums'
import type { IRaffleLive, ISpinResult } from '../../types/responses/raffle-live.response'
import { liveErrorNeedsRefetch } from '../../utils/live-error.utils'

/**
 * Every live action answers with the stage: it goes into the live read at once, so the screen
 * changes without waiting, and the read is asked again for the pool and the rounds.
 */
export function useLiveStageCache(id: Ref<string>) {
  const queryClient = useQueryClient()

  /**
   * The screen reads the live state on a timer: a read already on its way carries the state from
   * before this write and would undo it when it lands, so it is dropped first (the cancel puts the
   * cache back at once, before the write).
   */
  function write(update: (live: IRaffleLive) => IRaffleLive) {
    const key = RAFFLE_QUERY_KEYS.live(id.value)
    void queryClient.cancelQueries({ queryKey: key })
    queryClient.setQueryData<IRaffleLive>(key, (live) => (live ? update(live) : live))
  }

  function writeStage(stage: ILiveStage) {
    write((live) => ({ ...live, stage: { ...stage } }))
  }

  function refresh() {
    return queryClient.invalidateQueries({ queryKey: RAFFLE_QUERY_KEYS.live(id.value) })
  }

  function afterSuccess(stage: ILiveStage) {
    writeStage(stage)
    void refresh()
  }

  /** The spin answer carries the list size at that moment: the wheel is drawn with it. */
  function afterSpin(result: ISpinResult) {
    write((live) => ({ ...live, stage: { ...result.stage }, ticketCount: result.ticketCount }))
    void refresh()
  }

  function afterError(error: unknown) {
    if (liveErrorNeedsRefetch(error)) void refresh()
  }

  return { writeStage, refresh, afterSuccess, afterSpin, afterError }
}

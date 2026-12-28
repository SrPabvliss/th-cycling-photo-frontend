import { computed, onScopeDispose, reactive, ref, shallowRef, watch, type Ref } from 'vue'

import { useVisiblePolling } from '@/shared/composables/use-visible-polling'

import { useReleaseRound } from './mutations/use-release-round'
import { useResetRehearsal } from './mutations/use-reset-rehearsal'
import { useRespondRound } from './mutations/use-respond-round'
import { useSpinRaffle } from './mutations/use-spin-raffle'
import { useUpdateLiveStage } from './mutations/use-update-live-stage'
import { useVoidRaffleRound } from './mutations/use-void-raffle-round'
import { useLiveStageCache } from './mutations/live-stage-cache'
import { useRaffleLiveQuery } from './queries/use-raffle-live'
import { useServerClock } from './use-server-clock'
import { useWheelSpin } from '../presentation/components/RaffleWheel/use-wheel-spin'
import {
  DEFAULT_RESPONSE_RULES,
  type ILiveStage,
  type RoundKind,
  type RoundMode,
  type VoidReason,
} from '../types/raffle-enums'
import type { IUpdateLiveStageRequest } from '../types/requests/update-live-stage.request'
import type {
  IRaffleLiveHolder,
  IRaffleLivePrizeItem,
  IRaffleRound,
} from '../types/responses/raffle-live.response'
import { deriveIsland, derivePhase, stageAfterResult } from '../utils/island-state.utils'
import { liveErrorCopy } from '../utils/live-error.utils'
import { shortName } from '../utils/raffle-format.utils'
import { holderStatus, type IHolderStatus } from '../utils/response-clock.utils'
import { FLASH_MS, SPIN_MS, SUSPENSE_MS } from '../utils/wheel-geometry.utils'

export type LiveFlashKind = 'live' | 'rehearsal'

/**
 * `screen`: the device that shows the wheel (on its own, or as the clean display of a remote).
 * `control`: the remote control page; it never draws the wheel.
 */
export type LiveRole = 'screen' | 'control'

/** How often a remote display and the control page read the live state. */
export const REMOTE_POLL_MS = 1000
/** How often a screen that drives the show itself reads it: enough to notice a control opening. */
export const LOCAL_POLL_MS = 2000

/**
 * The display sees a round up to one poll after the control created it: the control waits that
 * much longer before it offers «Seguir», so the display has shown the winner by then.
 */
const CONTROL_LAG_MS = REMOTE_POLL_MS

/** How long the island says that a clock reached 0. */
export const CLOCK_ALERT_MS = 8000

const ROUND_TAG: Record<RoundKind, (rank: number | null) => string> = {
  prize: () => 'Ganó',
  elimination: () => 'Fuera',
  alternate: (rank) => (rank ? `Suplente ${rank}` : 'Suplente'),
}

/** A prize whose holder has the response clock of the stream on (board NR-EsperaA). */
export interface IWaitingHolder {
  prize: IRaffleLivePrizeItem
  holder: IRaffleLiveHolder
  status: IHolderStatus
}

/** Non-voided alternate rounds of a prize, seq ascending. */
export function alternateRoundsOf(rounds: IRaffleRound[], prizeId: string | null): IRaffleRound[] {
  return rounds
    .filter((r) => r.kind === 'alternate' && r.prizeId === prizeId && !r.voidedAt)
    .sort((a, b) => a.seq - b.seq)
}

/**
 * The prizes as the public may see them: a round whose spin has not landed yet is not a winner
 * (or a waiting alternate) on screen, although the server already has it.
 */
export function hideUnrevealedRound(
  prizes: IRaffleLivePrizeItem[],
  roundId: string | null,
): IRaffleLivePrizeItem[] {
  if (!roundId) return prizes
  return prizes.map((prize) => {
    const hidesWinner = prize.winner?.roundId === roundId
    const hidesAlternate = prize.alternates.some((a) => a.roundId === roundId)
    if (!hidesWinner && !hidesAlternate) return prize
    return {
      ...prize,
      winner: hidesWinner ? null : prize.winner,
      alternates: prize.alternates.filter((a) => a.roundId !== roundId),
    }
  })
}

/**
 * Runs the live show on one device: reads the live state, sends every action to the server and
 * plays each new round on the wheel. The server picks the ticket; this only animates to it.
 */
export function useLiveDirector(
  raffleId: Ref<string>,
  opts: { controlledRemotely: Ref<boolean>; role?: LiveRole },
) {
  const role = opts.role ?? 'screen'
  const liveQuery = useRaffleLiveQuery(raffleId)
  const cache = useLiveStageCache(raffleId)
  const spinMutation = useSpinRaffle(raffleId)
  const stageMutation = useUpdateLiveStage(raffleId)
  const voidMutation = useVoidRaffleRound(raffleId)
  const resetMutation = useResetRehearsal(raffleId)
  const respondMutation = useRespondRound(raffleId)
  const releaseMutation = useReleaseRound(raffleId)

  const live = computed(() => liveQuery.data.value)
  const stage = computed(() => live.value?.stage)

  const animatingRoundId = ref<string | null>(null)
  const suspenseUntil = ref<number | null>(null)
  const now = ref(Date.now())
  const spinPending = ref(false)
  /** The round this screen just played: shown until the live read brings it in its rounds. */
  const playedRound = shallowRef<IRaffleRound | null>(null)
  /** The wheel keeps the pool it had before the spin, so the landing slice never looks gone. */
  const poolBeforeSpin = ref<number[] | null>(null)

  const flash = ref<LiveFlashKind | null>(null)
  const panelOpen = ref(false)
  const error = ref<string | null>(null)

  const wheel = useWheelSpin(computed(() => Math.max(1, live.value?.ticketCount ?? 1)))

  const remoteConnected = computed(() => live.value?.remoteConnected ?? false)
  /**
   * A display of a remote control: reads the live state every second and plays what it finds.
   * Chosen in «Antes de empezar», or any screen while a control is connected: a control always
   * drives a screen that is open.
   */
  const remoteDisplay = computed(
    () => role === 'screen' && (opts.controlledRemotely.value || remoteConnected.value),
  )
  /** Results this device already played or found on screen when it opened. */
  const seenResults = reactive(new Set<string>())

  const phase = computed(() => {
    const stored = stage.value?.resultRoundId ?? null
    // A result another device created and this screen has not played yet waits for its spin.
    const unplayed = role === 'screen' && !!stored && !seenResults.has(stored)
    return derivePhase({
      // While the spin request is out the stage stays as it was; the answer starts the animation.
      resultRoundId: spinPending.value || unplayed ? null : stored,
      animatingRoundId: animatingRoundId.value,
      suspenseUntil: suspenseUntil.value,
      now: now.value,
    })
  })

  function findRound(id: string | null | undefined): IRaffleRound | null {
    if (!id) return null
    const stored = live.value?.rounds.find((r) => r.id === id)
    if (stored) return stored
    return playedRound.value?.id === id ? playedRound.value : null
  }

  const shownRound = computed<IRaffleRound | null>(() => {
    if (animatingRoundId.value) return findRound(animatingRoundId.value)
    if (phase.value === 'idle') return null
    const round = findRound(stage.value?.resultRoundId)
    return round && !round.voidedAt ? round : null
  })

  const prizes = computed(() => live.value?.prizes ?? [])
  const rules = computed(() => live.value?.response ?? DEFAULT_RESPONSE_RULES)
  const prizesWithWinner = computed(() =>
    prizes.value.map((p) => ({
      id: p.id,
      position: p.position,
      // The prize just won counts as won before the live read comes back.
      hasWinner:
        !!p.winner || (shownRound.value?.kind === 'prize' && shownRound.value.prizeId === p.id),
    })),
  )

  /** The live rounds plus the one this screen just played, before the live read brings it. */
  const knownRounds = computed(() => {
    const rounds = live.value?.rounds ?? []
    const played = playedRound.value
    return played && !rounds.some((r) => r.id === played.id) ? [...rounds, played] : rounds
  })

  /** 1-based rank of an alternate round among its prize's non-voided alternates. */
  function alternateRankOf(round: IRaffleRound): number | null {
    const waiting = prizes.value
      .find((p) => p.id === round.prizeId)
      ?.alternates.find((a) => a.roundId === round.id)
    if (waiting) return waiting.rank
    const index = alternateRoundsOf(knownRounds.value, round.prizeId).findIndex(
      (r) => r.id === round.id,
    )
    return index >= 0 ? index + 1 : null
  }

  // The response clocks: the server's time, once a second.
  const clock = useServerClock(computed(() => live.value?.clockOffsetMs ?? 0))

  /**
   * The round the wheel has not landed on yet: the server answers with the winner before the spin
   * ends, and the live read brings it into the prizes while the wheel still turns.
   */
  const unrevealedRoundId = computed(() => {
    if (animatingRoundId.value) return animatingRoundId.value
    if (phase.value === 'result') return null
    return stage.value?.resultRoundId ?? null
  })
  /** What the winners strip shows: nobody wins there before the stage says so. */
  const revealedPrizes = computed(() => hideUnrevealedRound(prizes.value, unrevealedRoundId.value))

  /** During the stream, every prize whose holder has not answered yet (clock on or run out). */
  const waitingHolders = computed<IWaitingHolder[]>(() => {
    if (rules.value.window !== 'during_live') return []
    return revealedPrizes.value.flatMap((prize) => {
      const holder = prize.winner
      if (!holder) return []
      const status = holderStatus(holder, rules.value.minutes, clock.now.value)
      return status.state === 'waiting' || status.state === 'expired'
        ? [{ prize, holder, status }]
        : []
    })
  })
  const selectedPrize = computed(
    () => prizes.value.find((p) => p.id === stage.value?.prizeId) ?? prizes.value[0] ?? null,
  )
  /** The prize the stage talks about: the one of the round on screen, else the chosen one. */
  const shownPrize = computed(() => {
    const id = shownRound.value?.prizeId
    if (shownRound.value && shownRound.value.kind !== 'elimination' && id) {
      return prizes.value.find((p) => p.id === id) ?? selectedPrize.value
    }
    return selectedPrize.value
  })

  /** For an alternate spin: whether the chosen prize has its winner and room for one more. */
  const alternateRoom = computed(() => {
    const prize = selectedPrize.value
    if (!prize) return { hasHolder: false, full: true }
    const spun = alternateRoundsOf(knownRounds.value, prize.id).length
    return {
      hasHolder: !!prize.winner || spun > 0,
      full: spun >= rules.value.alternatesPerPrize,
    }
  })

  const wheelPool = computed(() => poolBeforeSpin.value ?? live.value?.pool ?? [])
  const wheelHit = computed(() =>
    phase.value === 'result' && shownRound.value ? shownRound.value.ticketNumber : null,
  )

  const island = computed(() => {
    const s = stage.value
    const selected = selectedPrize.value
    const round = shownRound.value
    return deriveIsland({
      phase: phase.value,
      kind: s?.kind ?? 'elimination',
      mode: s?.mode ?? 'rehearsal',
      prizePosition: selected?.position ?? 1,
      selectedPrizeHasWinner: !!prizesWithWinner.value.find((p) => p.id === selected?.id)
        ?.hasWinner,
      allPrizesHaveWinner:
        prizesWithWinner.value.length > 0 && prizesWithWinner.value.every((p) => p.hasWinner),
      poolCount: live.value?.pool.length ?? 0,
      spinPending: spinPending.value,
      controlledRemotely: remoteDisplay.value,
      remoteConnected: remoteConnected.value,
      result:
        round && phase.value === 'result'
          ? {
              shortName: shortName(round.firstName, round.lastName),
              ticketNumber: round.ticketNumber,
              tag: ROUND_TAG[round.kind](
                round.kind === 'alternate' ? alternateRankOf(round) : null,
              ),
            }
          : null,
      alternates: s?.kind === 'alternate' ? alternateRoom.value : null,
    })
  })

  // A clock that reaches 0 is said on the island for a moment (board NR-Control).
  const clockAlert = ref<string | null>(null)
  let alertTimer: ReturnType<typeof setTimeout> | undefined
  const expiredSeen = new Set<string>()
  let expiredPrimed = false
  watch(
    () => waitingHolders.value.filter((w) => w.status.state === 'expired'),
    (expired) => {
      if (!live.value) return
      const fresh = expired.filter((w) => !expiredSeen.has(w.holder.roundId))
      fresh.forEach((w) => expiredSeen.add(w.holder.roundId))
      // What had already run out when this device opened is in the panel, not an alert.
      if (!expiredPrimed) {
        expiredPrimed = true
        return
      }
      const last = fresh[fresh.length - 1]
      if (!last) return
      clockAlert.value = `Se acabó el tiempo · ${last.prize.name}`
      clearTimeout(alertTimer)
      alertTimer = setTimeout(() => {
        clockAlert.value = null
      }, CLOCK_ALERT_MS)
    },
  )

  // The screen always reads the live state: every second while a control drives it, every two
  // while it drives itself, so a control that opens is noticed and its rounds are played.
  const open = computed(() => !!raffleId.value && !live.value?.closed)
  const fastPolling = computed(() => open.value && (role === 'control' || remoteDisplay.value))
  const slowPolling = computed(() => open.value && role === 'screen' && !remoteDisplay.value)
  const poll = () => liveQuery.refetch({ cancelRefetch: false })
  useVisiblePolling(fastPolling, REMOTE_POLL_MS, poll)
  useVisiblePolling(slowPolling, LOCAL_POLL_MS, poll)

  // A screen plays every round it did not start itself (a control, a spin whose answer got lost)
  // with the full spin; the result stored when it opens (a reload) is only shown, never replayed.
  let primed = false
  watch(
    () => [stage.value?.resultRoundId ?? null, live.value?.rounds] as const,
    ([id]) => {
      if (!live.value) return
      if (!primed) {
        primed = true
        if (id) seenResults.add(id)
        return
      }
      if (role !== 'screen' || !id || seenResults.has(id)) return
      // This screen's own spin is out: its answer, or the reread after a failure, plays the round.
      if (spinPending.value) return
      if (animatingRoundId.value === id) {
        seenResults.add(id)
        return
      }
      const round = live.value.rounds.find((r) => r.id === id)
      if (!round) return
      seenResults.add(id)
      if (!round.voidedAt) void playRound(round)
    },
    { immediate: true },
  )

  // A result already stored when the screen opens (a reload): the wheel rests on it at once, with
  // no spin and no suspense.
  const restedOn = ref<string | null>(null)
  watch(
    () => (phase.value === 'result' ? shownRound.value : null),
    (round) => {
      if (!round || restedOn.value === round.id) return
      restedOn.value = round.id
      wheel.jumpTo(round.ticketNumber)
    },
    { immediate: true },
  )

  let suspenseTimer: ReturnType<typeof setTimeout> | undefined
  let flashTimer: ReturnType<typeof setTimeout> | undefined
  let controlTimer: ReturnType<typeof setTimeout> | undefined
  onScopeDispose(() => {
    clearTimeout(suspenseTimer)
    clearTimeout(flashTimer)
    clearTimeout(controlTimer)
    clearTimeout(alertTimer)
  })

  /** The control draws no wheel: it waits as long as the display takes to spin. */
  function waitLikeTheDisplay(): Promise<void> {
    clearTimeout(controlTimer)
    return new Promise((resolve) => {
      controlTimer = setTimeout(resolve, SPIN_MS + CONTROL_LAG_MS)
    })
  }

  function fail(err: unknown) {
    error.value = liveErrorCopy(err)
  }

  /** Animates a round to its ticket, then the suspense when it won a prize. Also for a remote display. */
  async function playRound(round: IRaffleRound): Promise<void> {
    // Synchronously first: no frame shows the bare result before the spin starts.
    seenResults.add(round.id)
    playedRound.value = round
    animatingRoundId.value = round.id
    panelOpen.value = false
    error.value = null
    // A ticket past the list this screen knows (the freeze grew it): the wheel needs the new size.
    if (round.ticketNumber > (live.value?.ticketCount ?? 0)) await liveQuery.refetch()
    const pool = live.value?.pool ?? []
    poolBeforeSpin.value = pool.includes(round.ticketNumber)
      ? [...pool]
      : [...pool, round.ticketNumber].sort((a, b) => a - b)
    await (role === 'control' ? waitLikeTheDisplay() : wheel.spinTo(round.ticketNumber))
    restedOn.value = round.id
    poolBeforeSpin.value = null
    if (round.kind === 'prize') {
      now.value = Date.now()
      suspenseUntil.value = now.value + SUSPENSE_MS
      clearTimeout(suspenseTimer)
      suspenseTimer = setTimeout(() => {
        now.value = Date.now()
        suspenseUntil.value = null
      }, SUSPENSE_MS)
    }
    animatingRoundId.value = null
    void liveQuery.refetch()
  }

  async function spin(): Promise<void> {
    const s = stage.value
    if (!s || spinPending.value || island.value.action !== 'spin') return
    panelOpen.value = false
    error.value = null
    spinPending.value = true
    let round: IRaffleRound
    try {
      const result = await spinMutation.mutateAsync({
        mode: s.mode,
        kind: s.kind,
        prizeId: s.kind !== 'elimination' ? (selectedPrize.value?.id ?? undefined) : undefined,
      })
      round = result.round
    } catch (err) {
      // The server may have made the round all the same (a timeout, a lost answer): the reread says.
      const made = await unseenResult()
      if (!made) {
        spinPending.value = false
        fail(err)
        panelOpen.value = true
        return
      }
      round = made
    }
    // The animation starts in the same tick the request ends: no frame shows the bare result.
    const played = playRound(round)
    spinPending.value = false
    await played
  }

  /** The result on the server that this screen has not played yet, after reading the live state again. */
  async function unseenResult(): Promise<IRaffleRound | null> {
    const { data } = await liveQuery.refetch()
    const id = data?.stage.resultRoundId
    if (!data || !id || seenResults.has(id)) return null
    const round = data.rounds.find((r) => r.id === id)
    return round && !round.voidedAt ? round : null
  }

  async function patchStage(patch: IUpdateLiveStageRequest): Promise<boolean> {
    const s = stage.value
    if (!s) return false
    error.value = null
    const optimistic: ILiveStage = {
      mode: patch.mode ?? s.mode,
      prizeId: patch.prizeId ?? s.prizeId,
      kind: patch.kind ?? s.kind,
      showWinners: patch.showWinners ?? s.showWinners,
      resultRoundId:
        patch.clearResult || (patch.mode && patch.mode !== s.mode) ? null : s.resultRoundId,
    }
    // Clearing names the result being cleared, so a late tap never wipes a newer one.
    const body: IUpdateLiveStageRequest =
      patch.clearResult && s.resultRoundId
        ? { ...patch, expectedResultRoundId: s.resultRoundId }
        : patch
    cache.writeStage(optimistic)
    try {
      await stageMutation.mutateAsync(body)
      return true
    } catch (err) {
      fail(err)
      void cache.refresh()
      return false
    }
  }

  const busy = computed(
    () => phase.value === 'spinning' || phase.value === 'suspense' || spinPending.value,
  )

  async function next(): Promise<void> {
    const round = shownRound.value
    const current = stage.value?.prizeId ?? selectedPrize.value?.id ?? null
    const target = stageAfterResult({
      round: round ? { kind: round.kind, prizeId: round.prizeId ?? current } : null,
      currentPrizeId: current,
      alternatesPerPrize: rules.value.window === 'after_live' ? rules.value.alternatesPerPrize : 0,
      alternatesSpun: round?.prizeId
        ? alternateRoundsOf(knownRounds.value, round.prizeId).length
        : 0,
      prizes: prizesWithWinner.value,
    })
    playedRound.value = null
    const done = await patchStage({
      clearResult: true,
      kind: target.kind,
      ...(target.prizeId ? { prizeId: target.prizeId } : {}),
    })
    // «Seguir» is on the island: the error only shows in the Options panel, so it opens.
    if (!done) panelOpen.value = true
  }

  function showFlash(kind: LiveFlashKind) {
    clearTimeout(flashTimer)
    flash.value = kind
    flashTimer = setTimeout(() => {
      flash.value = null
    }, FLASH_MS)
  }

  /** A mode this device changed without the big notice (the start from «Antes de empezar»). */
  let quietMode: RoundMode | null = null

  /** Switching to live deletes the rehearsal rounds on the server: the screen comes back clean. */
  async function setMode(mode: RoundMode, opts: { flash?: boolean } = {}): Promise<boolean> {
    if (busy.value || !stage.value) return false
    if (stage.value.mode === mode) return true
    panelOpen.value = false
    playedRound.value = null
    if (opts.flash ?? true) showFlash(mode)
    else quietMode = mode
    return patchStage({ mode })
  }

  // The control switched the mode: the display shows the same big notice the screen would.
  watch(
    () => stage.value?.mode,
    (mode, previous) => {
      if (!mode || !previous || mode === previous) return
      if (quietMode === mode) {
        quietMode = null
        return
      }
      if (remoteDisplay.value && flash.value !== mode) {
        playedRound.value = null
        showFlash(mode)
      }
    },
  )

  async function setPrize(id: string): Promise<void> {
    if (busy.value || stage.value?.prizeId === id) return
    // Choosing another prize with a result on screen leaves the result, as «Seguir» does.
    await patchStage({ prizeId: id, ...(phase.value === 'result' ? { clearResult: true } : {}) })
  }

  async function setKind(kind: RoundKind): Promise<void> {
    if (busy.value || stage.value?.kind === kind) return
    await patchStage({ kind })
  }

  async function setShowWinners(value: boolean): Promise<void> {
    await patchStage({ showWinners: value })
  }

  async function voidShown(reason: VoidReason, note?: string): Promise<boolean> {
    const round = shownRound.value
    if (!round || busy.value) return false
    error.value = null
    try {
      await voidMutation.mutateAsync({
        roundId: round.id,
        reason,
        ...(note?.trim() ? { note: note.trim() } : {}),
      })
      playedRound.value = null
      return true
    } catch (err) {
      fail(err)
      return false
    }
  }

  /** «Respondió» / «Sí respondió, a última hora». */
  async function respond(roundId: string): Promise<boolean> {
    error.value = null
    try {
      await respondMutation.mutateAsync(roundId)
      return true
    } catch (err) {
      fail(err)
      return false
    }
  }

  /** «Sortear de nuevo»: the server points the stage at the prize, with a prize round. */
  async function release(roundId: string): Promise<boolean> {
    if (busy.value) return false
    error.value = null
    try {
      await releaseMutation.mutateAsync(roundId)
      playedRound.value = null
      return true
    } catch (err) {
      fail(err)
      return false
    }
  }

  async function resetRehearsal(): Promise<boolean> {
    if (busy.value || stage.value?.mode !== 'rehearsal') return false
    error.value = null
    try {
      await resetMutation.mutateAsync()
      playedRound.value = null
      return true
    } catch (err) {
      fail(err)
      return false
    }
  }

  return {
    query: liveQuery,
    role,
    live,
    stage,
    phase,
    island,
    wheel,
    wheelPool,
    wheelHit,
    shownRound,
    shownPrize,
    selectedPrize,
    prizesWithWinner,
    revealedPrizes,
    flash,
    panelOpen,
    error,
    busy,
    voidPending: voidMutation.isPending,
    responsePending: computed(
      () => respondMutation.isPending.value || releaseMutation.isPending.value,
    ),
    rules,
    clockNow: clock.now,
    waitingHolders,
    clockAlert,
    alternateRankOf,
    knownRounds,
    respond,
    release,
    spin,
    next,
    setMode,
    setPrize,
    setKind,
    setShowWinners,
    voidShown,
    resetRehearsal,
    playRound,
  }
}

export type LiveDirector = ReturnType<typeof useLiveDirector>

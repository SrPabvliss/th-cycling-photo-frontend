import { KIND_LABEL } from '../constants/raffle-copy'
import type { RoundKind, RoundMode } from '../types/raffle-enums'

/** What the live stage shows: the prize, the spinning wheel, the suspense number, the result. */
export type LivePhase = 'idle' | 'spinning' | 'suspense' | 'result'

export interface IPhaseInput {
  resultRoundId: string | null
  animatingRoundId: string | null
  suspenseUntil: number | null
  now: number
}

/**
 * A stored result with no local animation is shown at once: a reload during a result never spins
 * the wheel again nor replays the suspense.
 */
export function derivePhase(i: IPhaseInput): LivePhase {
  if (i.animatingRoundId) return 'spinning'
  if (i.suspenseUntil !== null && i.suspenseUntil > i.now) return 'suspense'
  if (i.resultRoundId) return 'result'
  return 'idle'
}

export interface IIslandResult {
  /** `Daniela M.` */
  shortName: string
  ticketNumber: number
  /** `Ganó`, `Fuera`, `Suplente 1`. */
  tag: string
}

export interface IslandInput {
  phase: LivePhase
  kind: RoundKind
  mode: RoundMode
  prizePosition: number
  selectedPrizeHasWinner: boolean
  allPrizesHaveWinner: boolean
  poolCount: number
  spinPending: boolean
  controlledRemotely: boolean
  remoteConnected: boolean
  /** The round on screen, when the phase is `result` (board Directo: who came out and the hint). */
  result?: IIslandResult | null
  /** With `kind: 'alternate'`: whether the chosen prize has a winner and room for alternates. */
  alternates?: { hasHolder: boolean; full: boolean } | null
}

export interface IslandState {
  visible: boolean
  action: 'spin' | 'continue' | 'none'
  label: string
  disabled: boolean
  title: string
  subtitle: string
  panelSpinLabel: string
}

type Blocker =
  | 'result'
  | 'spinning'
  | 'all-won'
  | 'prize-won'
  | 'no-holder'
  | 'alternates-full'
  | 'empty'
  | null

/** An alternate is spun for a prize that already has its winner: the prize checks turn around. */
function prizeBlocker(i: IslandInput): Blocker {
  if (i.kind === 'alternate') {
    if (!i.alternates?.hasHolder) return 'no-holder'
    if (i.alternates.full) return 'alternates-full'
    return null
  }
  if (i.allPrizesHaveWinner) return 'all-won'
  if (i.selectedPrizeHasWinner) return 'prize-won'
  return null
}

function blocker(i: IslandInput): Blocker {
  if (i.phase === 'result') return 'result'
  if (i.phase === 'spinning' || i.phase === 'suspense' || i.spinPending) return 'spinning'
  const prize = prizeBlocker(i)
  if (prize) return prize
  if (i.poolCount === 0) return 'empty'
  return null
}

const ISLAND_LABEL: Record<Exclude<Blocker, null>, string> = {
  result: 'Seguir',
  spinning: 'Girando',
  'all-won': 'Premios completos',
  'prize-won': 'Elige otro premio',
  'no-holder': 'Primero el ganador',
  'alternates-full': 'Suplentes completos',
  empty: 'No quedan tickets',
}

const PANEL_LABEL: Record<Exclude<Blocker, null>, string> = {
  result: 'Primero sigue o anula',
  spinning: 'Girando',
  'all-won': 'Todos los premios tienen ganador',
  'prize-won': 'Este premio ya tiene ganador',
  'no-holder': 'Este premio todavía no tiene ganador',
  'alternates-full': 'Este premio ya tiene todos sus suplentes',
  empty: 'No quedan tickets',
}

export function deriveIsland(i: IslandInput): IslandState {
  const block = blocker(i)
  const action = block === null ? 'spin' : block === 'result' ? 'continue' : 'none'
  const showResult = i.phase === 'result' && i.result
  return {
    visible:
      !(i.controlledRemotely && i.remoteConnected) &&
      i.phase !== 'spinning' &&
      i.phase !== 'suspense',
    action,
    label: block === null ? 'Girar' : ISLAND_LABEL[block],
    disabled: action === 'none',
    title: showResult
      ? `${i.result!.shortName} · ${i.result!.ticketNumber}`
      : `Premio ${i.prizePosition}`,
    subtitle: showResult
      ? `${i.result!.tag} · anular en Opciones`
      : `${KIND_LABEL[i.kind]} · ${i.mode === 'rehearsal' ? 'ensayo' : 'en vivo'}`,
    panelSpinLabel: block === null ? 'Girar' : PANEL_LABEL[block],
  }
}

/** The next prize by position after `fromId` without a winner, wrapping; `fromId` when none is left. */
export function nextPendingPrizeId(
  prizes: { id: string; position: number; hasWinner: boolean }[],
  fromId: string | null,
): string | null {
  const ordered = [...prizes].sort((a, b) => a.position - b.position)
  const start = ordered.findIndex((p) => p.id === fromId)
  for (let k = 1; k <= ordered.length; k++) {
    const prize = ordered[(start + k + ordered.length) % ordered.length]
    if (prize && !prize.hasWinner) return prize.id
  }
  return fromId
}

export interface IStageAfterInput {
  /** The round on screen when «Seguir» is tapped. */
  round: { kind: RoundKind; prizeId: string | null } | null
  currentPrizeId: string | null
  /** Alternates the stream spins after each winner: 0 in `during_live`. */
  alternatesPerPrize: number
  /** Non-voided alternate rounds of the round's prize, the one on screen included. */
  alternatesSpun: number
  prizes: { id: string; position: number; hasWinner: boolean }[]
}

/**
 * Where «Seguir» takes the stage. After a winner, and after each alternate, the same prize gets
 * its alternates (`after_live`); then the next prize without a winner, with an elimination.
 */
export function stageAfterResult(i: IStageAfterInput): { kind: RoundKind; prizeId: string | null } {
  const round = i.round
  if (!round || round.kind === 'elimination' || !round.prizeId) {
    return { kind: 'elimination', prizeId: i.currentPrizeId }
  }
  if (i.alternatesSpun < i.alternatesPerPrize) return { kind: 'alternate', prizeId: round.prizeId }
  return { kind: 'elimination', prizeId: nextPendingPrizeId(i.prizes, round.prizeId) }
}

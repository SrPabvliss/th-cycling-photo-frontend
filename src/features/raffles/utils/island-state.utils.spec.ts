import { describe, expect, it } from 'vitest'

import {
  deriveIsland,
  derivePhase,
  nextPendingPrizeId,
  stageAfterResult,
  type IslandInput,
} from './island-state.utils'

const BASE: IslandInput = {
  phase: 'idle',
  kind: 'elimination',
  mode: 'rehearsal',
  prizePosition: 1,
  selectedPrizeHasWinner: false,
  allPrizesHaveWinner: false,
  poolCount: 207,
  spinPending: false,
  controlledRemotely: false,
  remoteConnected: false,
}

describe('derivePhase', () => {
  const none = { resultRoundId: null, animatingRoundId: null, suspenseUntil: null, now: 1000 }

  it('is idle with nothing on screen', () => {
    expect(derivePhase(none)).toBe('idle')
  })

  it('spins while a round animates', () => {
    expect(derivePhase({ ...none, animatingRoundId: 'r1', resultRoundId: 'r1' })).toBe('spinning')
  })

  it('holds the suspense until its time passes', () => {
    expect(derivePhase({ ...none, resultRoundId: 'r1', suspenseUntil: 2000 })).toBe('suspense')
    expect(derivePhase({ ...none, resultRoundId: 'r1', suspenseUntil: 900 })).toBe('result')
  })

  it('derivePhase returns result for a stored result with no local animation', () => {
    expect(derivePhase({ ...none, resultRoundId: 'r1' })).toBe('result')
  })
})

describe('deriveIsland', () => {
  it('offers Girar when nothing blocks a spin', () => {
    const s = deriveIsland(BASE)
    expect(s).toMatchObject({
      action: 'spin',
      label: 'Girar',
      disabled: false,
      panelSpinLabel: 'Girar',
    })
    expect(s.title).toBe('Premio 1')
    expect(s.subtitle).toBe('Eliminación · ensayo')
  })

  it('says en vivo and Por el premio in the subtitle', () => {
    expect(deriveIsland({ ...BASE, mode: 'live', kind: 'prize' }).subtitle).toBe(
      'Por el premio · en vivo',
    )
  })

  it('offers Seguir on a result', () => {
    const s = deriveIsland({ ...BASE, phase: 'result' })
    expect(s).toMatchObject({ action: 'continue', label: 'Seguir', disabled: false })
    expect(s.panelSpinLabel).toBe('Primero sigue o anula')
  })

  it('shows who came out on a result', () => {
    const s = deriveIsland({
      ...BASE,
      phase: 'result',
      result: { shortName: 'Daniela M.', ticketNumber: 41, tag: 'Fuera' },
    })
    expect(s.title).toBe('Daniela M. · 41')
    expect(s.subtitle).toBe('Fuera · anular en Opciones')
  })

  it('spin is disabled while the spin request is in flight', () => {
    const s = deriveIsland({ ...BASE, spinPending: true })
    expect(s).toMatchObject({
      disabled: true,
      label: 'Girando',
      action: 'none',
      panelSpinLabel: 'Girando',
    })
  })

  it('is disabled while spinning', () => {
    expect(deriveIsland({ ...BASE, phase: 'spinning' })).toMatchObject({
      disabled: true,
      label: 'Girando',
    })
  })

  it('says Premios completos when every prize has a winner', () => {
    const s = deriveIsland({ ...BASE, allPrizesHaveWinner: true, selectedPrizeHasWinner: true })
    expect(s).toMatchObject({ disabled: true, label: 'Premios completos', action: 'none' })
    expect(s.panelSpinLabel).toBe('Todos los premios tienen ganador')
  })

  it('asks for another prize when the chosen one has a winner', () => {
    const s = deriveIsland({ ...BASE, selectedPrizeHasWinner: true })
    expect(s).toMatchObject({ disabled: true, label: 'Elige otro premio' })
    expect(s.panelSpinLabel).toBe('Este premio ya tiene ganador')
  })

  it('says No quedan tickets on an empty wheel', () => {
    const s = deriveIsland({ ...BASE, poolCount: 0 })
    expect(s).toMatchObject({
      disabled: true,
      label: 'No quedan tickets',
      panelSpinLabel: 'No quedan tickets',
    })
  })

  it('hides while spinning and during the suspense', () => {
    expect(deriveIsland({ ...BASE, phase: 'spinning' }).visible).toBe(false)
    expect(deriveIsland({ ...BASE, phase: 'suspense' }).visible).toBe(false)
    expect(deriveIsland({ ...BASE, phase: 'result' }).visible).toBe(true)
  })

  it('island hides while a connected remote controls it and comes back when it disconnects', () => {
    expect(deriveIsland({ ...BASE, controlledRemotely: true, remoteConnected: true }).visible).toBe(
      false,
    )
    expect(
      deriveIsland({ ...BASE, controlledRemotely: true, remoteConnected: false }).visible,
    ).toBe(true)
  })
})

describe('nextPendingPrizeId', () => {
  const prizes = [
    { id: 'p3', position: 3, hasWinner: false },
    { id: 'p1', position: 1, hasWinner: true },
    { id: 'p2', position: 2, hasWinner: true },
  ]

  it('nextPendingPrizeId wraps and skips winners', () => {
    expect(nextPendingPrizeId(prizes, 'p1')).toBe('p3')
    expect(
      nextPendingPrizeId(
        [
          { id: 'p1', position: 1, hasWinner: false },
          { id: 'p2', position: 2, hasWinner: true },
          { id: 'p3', position: 3, hasWinner: true },
        ],
        'p3',
      ),
    ).toBe('p1')
  })

  it('keeps the prize when none is left', () => {
    expect(
      nextPendingPrizeId(
        prizes.map((p) => ({ ...p, hasWinner: true })),
        'p2',
      ),
    ).toBe('p2')
  })
})

describe('deriveIsland with alternates', () => {
  const ALT: IslandInput = {
    ...BASE,
    kind: 'alternate',
    selectedPrizeHasWinner: true,
    allPrizesHaveWinner: true,
  }

  it('spins an alternate for a prize that already has its winner', () => {
    const s = deriveIsland({ ...ALT, alternates: { hasHolder: true, full: false } })
    expect(s).toMatchObject({ action: 'spin', label: 'Girar' })
    expect(s.subtitle).toBe('Suplente · ensayo')
  })

  it('stops when the prize has all its alternates or no winner yet', () => {
    expect(deriveIsland({ ...ALT, alternates: { hasHolder: true, full: true } })).toMatchObject({
      disabled: true,
      label: 'Suplentes completos',
      panelSpinLabel: 'Este premio ya tiene todos sus suplentes',
    })
    expect(deriveIsland({ ...ALT, alternates: { hasHolder: false, full: false } })).toMatchObject({
      disabled: true,
      label: 'Primero el ganador',
    })
  })

  it('shows the alternate tag on a result', () => {
    const s = deriveIsland({
      ...ALT,
      phase: 'result',
      result: { shortName: 'Camila T.', ticketNumber: 43, tag: 'Suplente 1' },
    })
    expect(s.subtitle).toBe('Suplente 1 · anular en Opciones')
  })
})

describe('stageAfterResult', () => {
  const prizes = [
    { id: 'p1', position: 1, hasWinner: true },
    { id: 'p2', position: 2, hasWinner: false },
  ]
  const base = { currentPrizeId: 'p1', prizes, alternatesPerPrize: 2, alternatesSpun: 0 }

  it('after a winner spins the alternates of the same prize, then the next prize', () => {
    const won = { kind: 'prize' as const, prizeId: 'p1' }
    expect(stageAfterResult({ ...base, round: won })).toEqual({ kind: 'alternate', prizeId: 'p1' })
    const alt = { kind: 'alternate' as const, prizeId: 'p1' }
    expect(stageAfterResult({ ...base, round: alt, alternatesSpun: 1 })).toEqual({
      kind: 'alternate',
      prizeId: 'p1',
    })
    expect(stageAfterResult({ ...base, round: alt, alternatesSpun: 2 })).toEqual({
      kind: 'elimination',
      prizeId: 'p2',
    })
  })

  it('without alternates goes to the next prize, and an elimination keeps the prize', () => {
    expect(
      stageAfterResult({ ...base, alternatesPerPrize: 0, round: { kind: 'prize', prizeId: 'p1' } }),
    ).toEqual({ kind: 'elimination', prizeId: 'p2' })
    expect(stageAfterResult({ ...base, round: { kind: 'elimination', prizeId: 'p1' } })).toEqual({
      kind: 'elimination',
      prizeId: 'p1',
    })
    expect(stageAfterResult({ ...base, round: null })).toEqual({
      kind: 'elimination',
      prizeId: 'p1',
    })
  })
})

import { describe, expect, it } from 'vitest'

import {
  labelStep,
  labelledTickets,
  restingRotation,
  sliceStates,
  slicePath,
  ticketUnderPointer,
  wheelTargetRotation,
} from './wheel-geometry.utils'

describe('wheelTargetRotation', () => {
  it('target lands on the ticket for every size and jitter', () => {
    for (const total of [1, 7, 207, 983]) {
      for (const n of [1, Math.ceil(total / 2), total]) {
        for (const jitter of [-1, 0, 1]) {
          for (const from of [0, 1234.5, -50]) {
            const to = wheelTargetRotation(from, n, total, jitter)
            expect(ticketUnderPointer(to, total)).toBe(n)
            expect(to - from).toBeGreaterThanOrEqual(5 * 360)
            expect(to - from).toBeLessThan(6 * 360)
          }
        }
      }
    }
  })

  it('a resting rotation shows the ticket under the pointer', () => {
    expect(ticketUnderPointer(restingRotation(41, 207), 207)).toBe(41)
    expect(ticketUnderPointer(restingRotation(983, 983), 983)).toBe(983)
  })
})

describe('labels', () => {
  it('steps so the wheel never carries more than about 48 labels', () => {
    expect(labelStep(207)).toBe(5)
    expect(labelStep(983)).toBe(25)
    expect(labelStep(12)).toBe(1)
  })

  it('labels ticket 1 and every step', () => {
    expect(labelledTickets(12)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect(labelledTickets(207).slice(0, 3)).toEqual([1, 5, 10])
    expect(labelledTickets(983).length).toBeLessThanOrEqual(Math.ceil(983 / 25) + 1)
  })
})

describe('sliceStates', () => {
  it('the hit ticket is drawn as hit, never as gone', () => {
    expect(sliceStates(5, [1, 2, 4, 5], 3)[2]).toBe('hit')
    expect(sliceStates(5, [1, 2, 4, 5], null)[2]).toBe('gone')
    expect(sliceStates(5, [1, 2, 4, 5], null)[0]).toBe('on')
  })
})

describe('slicePath', () => {
  it('starts at 12 o’clock', () => {
    expect(slicePath(0, 4, 100)).toBe('M0 0 L0.00 -100.00 A100 100 0 0 1 100.00 -0.00 Z')
  })

  it('draws a single ticket as the whole disc', () => {
    expect(slicePath(0, 1, 100)).toContain('A100 100 0 1 1 0 100')
  })
})

import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import RaffleWheel from './RaffleWheel.vue'

describe('RaffleWheel', () => {
  it('draws one slice per ticket and few labels on a big list', () => {
    const pool = Array.from({ length: 983 }, (_, i) => i + 1)
    const wrapper = mount(RaffleWheel, { props: { total: 983, pool, hit: null, rotation: 0 } })
    expect(wrapper.findAll('path')).toHaveLength(983)
    expect(wrapper.findAll('text').length).toBeLessThanOrEqual(Math.ceil(983 / 25) + 1)
  })

  it('draws the ticket that came out with the hit fill', () => {
    const wrapper = mount(RaffleWheel, {
      props: { total: 5, pool: [1, 2, 4, 5], hit: 3, rotation: 0 },
    })
    const slices = wrapper.findAll('path')
    expect(slices[2]!.attributes('fill')).toBe('#f3ca7b')
    expect(slices[0]!.attributes('fill')).toBe('#143456')
  })
})

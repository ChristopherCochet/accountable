import { describe, expect, it } from 'vitest'
import type { Deal, Stage } from '../../api/types'
import { columns, dragAcross, planDrop, type Layout } from './board'

const deal = (id: number, stage: Stage, position: number) => ({ id, stage, position }) as Deal

const deals = [deal(1, 'new', 0), deal(2, 'new', 1), deal(3, 'proposal', 0), deal(4, 'won', 0)]
const saved: Layout = {
  new: [1, 2],
  qualified: [],
  proposal: [3],
  negotiation: [],
  won: [4],
  lost: [],
}
const full = columns(deals)

describe('dragging a card', () => {
  it('makes room above or below the card it passes over', () => {
    expect(dragAcross(saved, 1, 3, false)).toMatchObject({ new: [2], proposal: [1, 3] })
    expect(dragAcross(saved, 1, 3, true)).toMatchObject({ new: [2], proposal: [3, 1] })
  })

  it('goes to an empty column', () => {
    expect(dragAcross(saved, 1, 'lost', false)).toMatchObject({ new: [2], lost: [1] })
  })

  it('changes nothing within its own column or over nothing', () => {
    expect(dragAcross(saved, 1, 2, false)).toBeNull()
    expect(dragAcross(saved, 1, 99, false)).toBeNull()
  })
})

describe('dropping a card', () => {
  it('saves a new place in the same column', () => {
    expect(planDrop(saved, saved, full, deals[0], 2)).toEqual({
      stage: 'new',
      position: 1,
      reopened: false,
    })
  })

  it('saves nothing when the card is back where it was', () => {
    expect(planDrop(saved, saved, full, deals[0], 1)).toBeNull()
    expect(planDrop(saved, saved, full, deal(99, 'new', 0), 1)).toBeNull()
  })

  it('notices a won deal being reopened', () => {
    const layout = dragAcross(saved, 4, 3, false)!
    expect(planDrop(layout, saved, full, deals[3], 4)).toEqual({
      stage: 'proposal',
      position: 0,
      reopened: true,
    })
  })
})

import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { FunnelStage } from '../../api/types'
import { River, riverHeights } from './River'

describe('River', () => {
  it('makes heights match the values, including zero', () => {
    expect(riverHeights([200, 100, 50, 0], 100)).toEqual([100, 50, 25, 0])
    expect(riverHeights([0, 0], 100)).toEqual([0, 0])
  })

  it('draws each stage at its height, with its figures', () => {
    const funnel: FunnelStage[] = [
      { stage: 'new', value: 1000, count: 4 },
      { stage: 'qualified', value: 500, count: 1 },
      { stage: 'won', value: 0, count: 0 },
    ]
    const { container } = render(<River funnel={funnel} />)
    const heights = [...container.querySelectorAll('path')].map((p) => p.dataset.height)
    expect(heights).toEqual(['250', '125', '0'])
    expect(screen.getAllByRole('listitem')[1]).toHaveTextContent('Qualified$500 USD1 deal')
    expect(container.innerHTML).not.toContain('NaN')
  })
})

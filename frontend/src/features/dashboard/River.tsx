import type { FunnelStage } from '../../api/types'
import { Money } from '../../components/Money'
import { STAGE_NAMES } from '../../rules'
import { STAGE_STYLES } from '../deals/stageStyles'

const WIDTH = 1000
const HEIGHT = 250
const MIDDLE = HEIGHT / 2

/** Each height as a share of the largest value. Zero stays zero. */
export function riverHeights(values: number[], tallest = HEIGHT) {
  const max = Math.max(...values, 0)
  return values.map((value) => (max ? (value / max) * tallest : 0))
}

/** A flat stretch, then a curve into the next stage's height. */
function segment(left: number, right: number, height: number, next: number) {
  const bend = left + (right - left) * 0.55
  const half = (bend + right) / 2
  const top = MIDDLE - height / 2
  const bottom = MIDDLE + height / 2
  const nextTop = MIDDLE - next / 2
  const nextBottom = MIDDLE + next / 2
  return [
    `M${left} ${top}H${bend}`,
    `C${half} ${top} ${half} ${nextTop} ${right} ${nextTop}`,
    `V${nextBottom}`,
    `C${half} ${nextBottom} ${half} ${bottom} ${bend} ${bottom}`,
    `H${left}Z`,
  ].join('')
}

/** The pipeline as a river: the height at each stage is the value that reached it. */
export function River({ funnel }: { funnel: FunnelStage[] }) {
  const heights = riverHeights(funnel.map((stage) => stage.value))
  const width = WIDTH / funnel.length

  return (
    <>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="block h-[250px] w-full"
        role="img"
        aria-label="River of the value reaching each stage, from New to Won"
      >
        {funnel.map((stage, index) => (
          <path
            key={stage.stage}
            data-stage={stage.stage}
            data-height={Math.round(heights[index])}
            fill={STAGE_STYLES[stage.stage].color}
            d={segment(
              index * width,
              (index + 1) * width,
              heights[index],
              heights[index + 1] ?? heights[index],
            )}
          />
        ))}
      </svg>
      <ul className="mt-4 grid grid-cols-5">
        {funnel.map((stage) => (
          <li key={stage.stage} className="pl-7">
            <p className="text-base font-semibold">{STAGE_NAMES[stage.stage]}</p>
            <p className="text-[17px] font-semibold">
              <Money value={stage.value} />
            </p>
            <p className="text-quiet">
              {stage.count} {stage.count === 1 ? 'deal' : 'deals'}
            </p>
          </li>
        ))}
      </ul>
    </>
  )
}

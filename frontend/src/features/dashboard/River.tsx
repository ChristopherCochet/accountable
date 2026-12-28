import { useState } from 'react'
import type { FunnelStage } from '../../api/types'
import { Money } from '../../components/Money'
import { STAGE_NAMES } from '../../rules'
import { STAGE_STYLES } from '../deals/stageStyles'
import { ChartTip } from './ChartTip'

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

const share = (part: number, whole: number) =>
  whole ? `${Math.round((part / whole) * 100)}%` : '0%'

function StageTip({ funnel, index }: { funnel: FunnelStage[]; index: number }) {
  const { stage, value, count } = funnel[index]
  const before = funnel[index - 1]
  return (
    <ChartTip
      title={STAGE_NAMES[stage]}
      rows={[
        ['Value', <Money value={value} />],
        ['Deals', count],
        ['Average deal', <Money value={count ? Math.round(value / count) : 0} />],
        [`Share of ${STAGE_NAMES[funnel[0].stage]} value`, share(value, funnel[0].value)],
        ...(before
          ? [
              [`Kept from ${STAGE_NAMES[before.stage]}`, share(value, before.value)] as [
                string,
                string,
              ],
            ]
          : []),
      ]}
    />
  )
}

/** Keeps the box inside the panel at both ends of the river. */
const tipPlace = (index: number, last: number) =>
  index === 0 ? 'left-2' : index === last ? 'right-2' : 'left-1/2 -translate-x-1/2'

/** The pipeline as a river: the height at each stage is the value that reached it. */
export function River({ funnel }: { funnel: FunnelStage[] }) {
  const heights = riverHeights(funnel.map((stage) => stage.value))
  const width = WIDTH / funnel.length
  const [active, setActive] = useState<number | null>(null)

  return (
    <>
      <div className="relative">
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
              opacity={active === null || active === index ? 1 : 0.45}
              d={segment(
                index * width,
                (index + 1) * width,
                heights[index],
                heights[index + 1] ?? heights[index],
              )}
            />
          ))}
        </svg>
        {/* Full-height hover areas, so a thin stage is as easy to point at as a tall one. */}
        <div className="absolute inset-0 grid grid-cols-5" onMouseLeave={() => setActive(null)}>
          {funnel.map((stage, index) => (
            <div key={stage.stage} className="relative">
              <button
                type="button"
                className="h-full w-full"
                aria-label={`${STAGE_NAMES[stage.stage]} stage details`}
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
              />
              <span className="num pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-2.5 py-1 text-sm font-semibold shadow-sm">
                {index
                  ? share(stage.value, funnel[index - 1].value)
                  : share(stage.value, stage.value)}
                <span className="sr-only">
                  {index ? ` kept from ${STAGE_NAMES[funnel[index - 1].stage]}` : ' starting value'}
                </span>
              </span>
              {active === index && (
                <div
                  className={`pointer-events-none absolute top-2 z-10 ${tipPlace(index, funnel.length - 1)}`}
                >
                  <StageTip funnel={funnel} index={index} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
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

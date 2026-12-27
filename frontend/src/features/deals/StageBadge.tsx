import type { Stage } from '../../api/types'
import { STAGE_NAMES } from '../../rules'
import { STAGE_STYLES } from './stageStyles'

export function StageBadge({ stage }: { stage: Stage }) {
  return <span className={`badge text-ink ${STAGE_STYLES[stage].badge}`}>{STAGE_NAMES[stage]}</span>
}

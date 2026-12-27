import type { Stage } from '../../api/types'

/** The stage colors, used on badges, board headers, card bars and the river. */
export const STAGE_STYLES: Record<
  Stage,
  { color: string; badge: string; header: string; bar: string }
> = {
  new: {
    color: '#118ab2',
    badge: 'bg-cerulean/20',
    // Darker than the chart color, so white text on it is readable.
    header: 'bg-cerulean-deep text-white',
    bar: 'bg-cerulean',
  },
  qualified: {
    color: '#ffc145',
    badge: 'bg-marigold/40',
    header: 'bg-marigold',
    bar: 'bg-marigold',
  },
  proposal: { color: '#f78c6b', badge: 'bg-coral/35', header: 'bg-coral', bar: 'bg-coral' },
  negotiation: { color: '#06d6a0', badge: 'bg-green/30', header: 'bg-green', bar: 'bg-green' },
  won: {
    color: '#04956f',
    badge: 'bg-won/25',
    header: 'bg-won-deep text-white',
    bar: 'bg-won',
  },
  lost: { color: '#cdd8db', badge: 'bg-mist/60', header: 'bg-mist', bar: 'bg-mist' },
}

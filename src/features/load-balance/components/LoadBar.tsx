import { cn } from '@/shared/lib/utils'
import { surplusLevel, type SurplusLevel } from '../lib/loadBalance'

// The part of the load that came back full is drawn striped, like the hazard tape of a loading dock:
// it reads as "this should not be here" without depending on colour alone.
const STRIPE: Record<SurplusLevel, { line: string; ground: string }> = {
  none: { line: '#a1a1aa', ground: '#e4e4e7' },
  ok:   { line: '#a1a1aa', ground: '#e4e4e7' },
  warn: { line: '#d97706', ground: '#fde68a' },
  high: { line: '#dc2626', ground: '#fecaca' },
}
const STRIPE_ANGLE = '135deg'
const STRIPE_WIDTH_PX = 3
const PERCENT = 100

export function stripes(level: SurplusLevel): React.CSSProperties {
  const { line, ground } = STRIPE[level]
  return {
    backgroundColor: ground,
    backgroundImage: `repeating-linear-gradient(${STRIPE_ANGLE}, ${line} 0 ${STRIPE_WIDTH_PX}px, transparent ${STRIPE_WIDTH_PX}px ${STRIPE_WIDTH_PX * 2}px)`,
  }
}

type Props = {
  loaded: number
  returnedFull: number
  /** The biggest load being compared: the bar's full width. */
  scaleMax: number
  size?: 'sm' | 'lg'
  className?: string
}

/**
 * One truck's load as a bar: its length is how much was loaded (against the biggest load in the
 * table), the solid part went out and stayed out, the striped end came back full.
 */
export function LoadBar({ loaded, returnedFull, scaleMax, size = 'sm', className }: Props) {
  const back = Math.max(0, returnedFull)
  const kept = Math.max(0, loaded - back)
  const span = kept + back
  const width = scaleMax > 0 ? Math.min(PERCENT, (span / scaleMax) * PERCENT) : 0
  const level = surplusLevel(loaded > 0 ? back / loaded : null)

  return (
    <div className={cn('w-full bg-zinc-100', size === 'lg' ? 'h-7 rounded' : 'h-2.5 rounded-sm', className)} aria-hidden>
      {span > 0 && (
        <div className={cn('flex h-full overflow-hidden', size === 'lg' ? 'rounded' : 'rounded-sm')} style={{ width: `${width}%` }}>
          {kept > 0 && <div className="h-full bg-zinc-800" style={{ flexGrow: kept, flexBasis: 0 }} />}
          {back > 0 && <div className="h-full" style={{ flexGrow: back, flexBasis: 0, ...stripes(level) }} />}
        </div>
      )}
    </div>
  )
}

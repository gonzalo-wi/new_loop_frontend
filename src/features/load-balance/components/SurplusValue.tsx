import { cn } from '@/shared/lib/utils'
import { surplusText } from '../lib/format'
import { hasNoRegisteredLoad, surplusLevel, type SurplusLevel } from '../lib/loadBalance'

const LEVEL_CLASS: Record<SurplusLevel, string> = {
  none: 'text-zinc-500',
  ok: 'text-zinc-700',
  warn: 'font-medium text-amber-700',
  high: 'font-semibold text-red-700',
}

type Props = { balance: { loaded: number; returnedFull: number; surplusRate: number | null }; className?: string }

/** The surplus percentage, coloured only when it needs attention; units back from no registered load say so. */
export function SurplusValue({ balance, className }: Props) {
  const noLoad = hasNoRegisteredLoad(balance)
  return (
    <span
      className={cn(
        'tabular-nums',
        noLoad ? 'text-xs font-medium text-amber-700' : cn('whitespace-nowrap', LEVEL_CLASS[surplusLevel(balance.surplusRate)]),
        className
      )}
    >
      {surplusText(balance)}
    </span>
  )
}

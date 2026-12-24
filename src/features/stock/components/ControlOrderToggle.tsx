import { useId } from 'react'
import { ArrowDownUp } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { CONTROL_ORDER_OPTIONS } from '../lib/controlOrder'
import type { ControlOrder } from '../types'

type Props = { value: ControlOrder; onChange: (order: ControlOrder) => void }

/** "Ordenar: Llegada | Reparto" for the controls list. */
export function ControlOrderToggle({ value, onChange }: Props) {
  const labelId = useId()
  return (
    <div className="flex items-center gap-1.5 border-l border-zinc-200 pl-3">
      <span id={labelId} className="flex items-center gap-1.5 text-xs font-medium text-zinc-500">
        <ArrowDownUp size={13} aria-hidden />
        Ordenar
      </span>
      <div role="group" aria-labelledby={labelId} className="flex h-9 rounded-md border border-zinc-200 bg-white p-0.5 shadow-card">
        {CONTROL_ORDER_OPTIONS.map((option) => {
          const active = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.value)}
              className={cn(
                'rounded px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40',
                active ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

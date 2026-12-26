import { BUSINESS_OPTIONS, type Business } from '@/shared/business'

type Props = {
  value: Business
  onChange: (value: Business) => void
}

export function BusinessSelector({ value, onChange }: Props) {
  return (
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Negocio">
      {BUSINESS_OPTIONS.map((option) => {
        const active = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-all ${
              active
                ? 'border-blue-500 bg-blue-50 text-blue-700 ring-4 ring-blue-500/10'
                : 'border-zinc-200 bg-zinc-50/60 text-zinc-600 hover:border-zinc-300'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

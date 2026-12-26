import { BUSINESS_LABELS, type Business } from '@/shared/business'

const STYLES: Record<Business, string> = {
  WATER:  'text-sky-700 bg-sky-50 border-sky-200',
  COFFEE: 'text-amber-800 bg-amber-50 border-amber-300',
}

export function BusinessBadge({ business }: { business: Business }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${STYLES[business]}`}
    >
      {BUSINESS_LABELS[business]}
    </span>
  )
}

import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { formatCount } from '@/features/performance/lib/format'
import { surplusText } from '../lib/format'
import type { RouteDetail } from '../lib/loadBalance'
import { LoadBar } from './LoadBar'
import { SurplusValue } from './SurplusValue'

type Props = { detail: RouteDetail }

const HEAD = 'px-3 py-1.5 text-left text-[11px] font-medium text-zinc-500'
const CELL = 'px-3 py-1.5 tabular-nums text-zinc-700'

/** One route opened up: which products come back and on which days. */
export function RouteDetailPanel({ detail }: Props) {
  const maxDayLoad = Math.max(0, ...detail.days.map((d) => Math.max(d.loaded, d.returnedFull)))
  return (
    <div className="grid gap-4 border-l-2 border-zinc-800 bg-zinc-50/70 px-5 py-4 lg:grid-cols-2">
      <div className="overflow-hidden rounded-md border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <caption className="border-b border-zinc-100 px-3 py-2 text-left text-xs font-semibold text-zinc-900">
            Qué producto vuelve
          </caption>
          <thead>
            <tr className="border-b border-zinc-100">
              <th scope="col" className={HEAD}>Producto</th>
              <th scope="col" className={`${HEAD} text-right`}>Cargado</th>
              <th scope="col" className={`${HEAD} text-right`}>Volvió lleno</th>
              <th scope="col" className={`${HEAD} text-right`}>Sobrante</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {detail.products.map((p) => (
              <tr key={p.productCode}>
                <th scope="row" className="px-3 py-1.5 text-left font-medium text-zinc-900">
                  {p.productName}
                  <span className="ml-2 text-xs font-normal text-zinc-500">{p.productCode}</span>
                </th>
                <td className={`${CELL} text-right`}>{formatCount(p.loaded)}</td>
                <td className={`${CELL} text-right`}>{formatCount(p.returnedFull)}</td>
                <td className="px-3 py-1.5 text-right"><SurplusValue balance={p} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="overflow-hidden rounded-md border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <caption className="border-b border-zinc-100 px-3 py-2 text-left text-xs font-semibold text-zinc-900">
            Viaje por viaje
          </caption>
          <thead>
            <tr className="border-b border-zinc-100">
              <th scope="col" className={HEAD}>Día</th>
              <th scope="col" className={`${HEAD} text-right`}>Cargado</th>
              <th scope="col" className={`${HEAD} text-right`}>Volvió lleno</th>
              <th scope="col" className={`${HEAD} w-28`}><span className="sr-only">Carga del día</span></th>
              <th scope="col" className={`${HEAD} text-right`}>Sobrante</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {detail.days.map((d) => (
              <tr key={d.date}>
                <th scope="row" className="whitespace-nowrap px-3 py-1.5 text-left font-medium capitalize text-zinc-900">
                  {format(parseISO(d.date), 'EEE dd/MM', { locale: es })}
                </th>
                <td className={`${CELL} text-right`}>{formatCount(d.loaded)}</td>
                <td className={`${CELL} text-right`}>{formatCount(d.returnedFull)}</td>
                <td className="px-3 py-1.5" title={`Sobrante ${surplusText(d)}`}>
                  <span className="sr-only">{`Sobrante ${surplusText(d)}`}</span>
                  <LoadBar loaded={d.loaded} returnedFull={d.returnedFull} scaleMax={maxDayLoad} />
                </td>
                <td className="px-3 py-1.5 text-right"><SurplusValue balance={d} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

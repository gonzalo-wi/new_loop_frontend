import { Package } from 'lucide-react'
import { DataTable, ExportButton, Panel } from '@/shared/components/ui'
import type { CsvRange } from '@/shared/lib/csv'
import type { TableColumn } from '@/shared/types'
import { formatCount } from '@/features/performance/lib/format'
import { useSortedRows } from '@/features/performance/hooks/useSortedRows'
import type { SortValue } from '@/features/performance/lib/sortRows'
import { PRODUCT_COLUMNS } from '../lib/exportColumns'
import { hasNoRegisteredLoad, type ProductBalance } from '../lib/loadBalance'
import { LoadBar } from './LoadBar'
import { SurplusValue } from './SurplusValue'

type Props = {
  products: ProductBalance[]
  range: CsvRange
  title?: string
  description?: string
  /** Names the exported file. */
  slug?: string
}

const DEFAULT_TITLE = 'Sobrante por producto'
const DEFAULT_DESCRIPTION = 'Qué producto vuelve lleno más seguido, sumando todos los repartos.'
const DEFAULT_SLUG = 'carga-vs-descarga-productos'

const num = (value: number) => <span className="tabular-nums">{formatCount(value)}</span>

const SORT_VALUE: Record<string, (p: ProductBalance) => SortValue> = {
  product: (p) => p.productName,
  routes: (p) => p.routes,
  loaded: (p) => p.loaded,
  returnedFull: (p) => p.returnedFull,
  surplusRate: (p) => (hasNoRegisteredLoad(p) ? Infinity : p.surplusRate),
}
const valueOf = (p: ProductBalance, key: string): SortValue => SORT_VALUE[key]?.(p) ?? null

/** Which products come back the most, across every route of the range. */
export function ProductsBalanceTable({
  products,
  range,
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  slug = DEFAULT_SLUG,
}: Props) {
  const { rows, sort, onSortChange } = useSortedRows(products, valueOf, { key: 'returnedFull', direction: 'desc' })
  const maxLoad = Math.max(0, ...products.map((p) => Math.max(p.loaded, p.returnedFull)))

  const columns: TableColumn<ProductBalance>[] = [
    { key: 'product', header: 'Producto', sortable: true,
      render: (p) => (
        <span>
          <span className="font-medium text-zinc-900">{p.productName}</span>
          <span className="ml-2 text-xs text-zinc-500">{p.productCode}</span>
        </span>
      ) },
    { key: 'routes', header: 'Repartos', align: 'right', sortable: true, render: (p) => num(p.routes) },
    { key: 'loaded', header: 'Cargado', align: 'right', sortable: true, render: (p) => num(p.loaded) },
    { key: 'returnedFull', header: 'Volvió lleno', align: 'right', sortable: true, render: (p) => num(p.returnedFull) },
    { key: 'bar', header: 'Carga', width: '26%',
      render: (p) => <LoadBar loaded={p.loaded} returnedFull={p.returnedFull} scaleMax={maxLoad} className="min-w-[140px]" /> },
    { key: 'surplusRate', header: 'Sobrante', align: 'right', sortable: true, render: (p) => <SurplusValue balance={p} /> },
  ]

  return (
    <Panel
      title={title}
      description={description}
      icon={Package}
      actions={<ExportButton slug={slug} range={range} rows={rows} columns={PRODUCT_COLUMNS} />}
    >
      <DataTable columns={columns} data={rows} sort={sort} onSortChange={onSortChange} getRowKey={(p) => p.productCode} />
    </Panel>
  )
}

import { formatPercent } from '@/features/performance/lib/format'
import { hasNoRegisteredLoad } from './loadBalance'

const EMPTY = '—'
const LOCALE = 'es-AR'
const PERCENT = 100
const ONE_DECIMAL = 10

/** A 0..1 surplus rate as "18,5 %"; "—" when nothing was loaded. */
export function formatSurplus(rate: number | null): string {
  return formatPercent(rate === null ? null : Math.round(rate * PERCENT * ONE_DECIMAL) / ONE_DECIMAL)
}

/** How many units out of every hundred loaded came back full. */
export function perHundred(rate: number | null): number | null {
  return rate === null ? null : Math.round(rate * PERCENT)
}

export function formatUnitsPerTrip(value: number | null): string {
  return value === null ? EMPTY : value.toLocaleString(LOCALE, { minimumFractionDigits: 0, maximumFractionDigits: 1 })
}

export const NO_REGISTERED_LOAD = 'Sin carga registrada'

/** What a surplus cell says: the percentage, "Sin carga registrada" when units came back from no load, "—" for nothing. */
export function surplusText(t: { loaded: number; returnedFull: number; surplusRate: number | null }): string {
  return hasNoRegisteredLoad(t) ? NO_REGISTERED_LOAD : formatSurplus(t.surplusRate)
}

/** The sentence at the top of the page. More units back than out is not a rate worth reading as "per hundred". */
export function balanceSentence(t: { loaded: number; returnedFull: number; surplusRate: number | null }): string {
  if (t.loaded === 0 && t.returnedFull === 0) return 'No se cargaron unidades en el período.'
  if (t.returnedFull > t.loaded) {
    return 'Volvieron más unidades llenas de las que se cargaron: revisá los controles de este período.'
  }
  return `De cada 100 unidades que salieron, ${perHundred(t.surplusRate)} volvieron llenas.`
}

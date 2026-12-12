import { describe, expect, it } from 'vitest'
import type { CsvColumn } from '@/shared/lib/csv'
import { MISSING_ENTRY_COLUMNS, REASON_COLUMNS } from '../exportColumns'

function line<T>(columns: CsvColumn<T>[], row: T) {
  return columns.map((c) => c.exportValue(row))
}

describe('MISSING_ENTRY_COLUMNS', () => {
  it('exports the day, the branch and the routes without entry', () => {
    expect(MISSING_ENTRY_COLUMNS.map((c) => c.header)).toEqual([
      'Fecha', 'Sucursal', 'Repartos que salieron', 'Sin control de entrada', 'Repartos sin entrada',
    ])
    expect(
      line(MISSING_ENTRY_COLUMNS, {
        branchId: 'b',
        branchName: 'Norte',
        controlDate: '2026-12-03',
        expectedEntries: 14,
        missingEntries: 2,
        missingRoutes: ['4', '12'],
      })
    ).toEqual(['03/12/2026', 'Norte', 14, 2, '4, 12'])
  })
})

describe('REASON_COLUMNS', () => {
  it('names the kind in Spanish and who wrote it', () => {
    expect(line(REASON_COLUMNS, { kind: 'REJECTION', reason: 'Faltan bidones', userId: 'u', username: 'jperez', count: 3 })).toEqual([
      'Rechazo', 'Faltan bidones', 'jperez', 3,
    ])
    expect(line(REASON_COLUMNS, { kind: 'CORRECTION', reason: 'Mal contado', userId: null, username: null, count: 1 })).toEqual([
      'Corrección', 'Mal contado', 'Sin usuario', 1,
    ])
  })
})

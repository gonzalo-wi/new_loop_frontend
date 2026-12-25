import { describe, expect, it } from 'vitest'
import { describeEvent } from '../activity'
import { ENTITY_LABELS, getActionStyle, humanizeAction } from '../constants'
import { integrationLabel } from '../integration-issues'
import type { AuditLog, IntegrationIssue } from '../types'

const log = (action: string) =>
  ({ action, entityName: 'StockControl', oldValue: null, newValue: null, reason: null }) as AuditLog

describe('Café sends in audits', () => {
  it('names Café in the integration issues', () => {
    expect(integrationLabel({ integration: 'CAFE' } as IntegrationIssue)).toBe('Café')
  })

  it('labels the Café send actions', () => {
    expect(humanizeAction('SEND_TO_CAFE')).toBe('Control enviado a Café')
    expect(humanizeAction('CAFE_ERROR')).toBe('Error de envío a Café')
    expect(getActionStyle('CAFE_ERROR')).toContain('red')
  })

  it('describes the Café send events', () => {
    expect(describeEvent(log('SEND_TO_CAFE'), 'Sistema')).toBe('Se envió el control de stock a Café')
    expect(describeEvent(log('CAFE_ERROR'), 'Sistema')).toBe('Falló el envío del control de stock a Café')
  })

  it('does not name one external system where any of them applies', () => {
    expect(ENTITY_LABELS.IntegrationLog).toBe('Envío a sistema externo')
    expect(humanizeAction('RETRY_INTEGRATION')).toBe('Reintentar envío')
    expect(describeEvent(log('RETRY_INTEGRATION'), 'Ana')).toBe('Ana reintentó un envío')
  })
})

import { describe, expect, it } from 'vitest'
import { createSseParser, toAssistantEvent } from '../sseParser'

describe('createSseParser', () => {
  it('parses complete events', () => {
    const parser = createSseParser()
    const out = parser.push('event: status\ndata: {"text":"Consultando LOOP…"}\n\nevent: done\ndata: {"question_id":"q1"}\n\n')
    expect(out).toEqual([
      { event: 'status', data: '{"text":"Consultando LOOP…"}' },
      { event: 'done', data: '{"question_id":"q1"}' },
    ])
  })

  it('keeps an event split across chunks until it is complete', () => {
    const parser = createSseParser()
    expect(parser.push('event: del')).toEqual([])
    expect(parser.push('ta\ndata: {"text":"Ho')).toEqual([])
    expect(parser.push('la"}\n')).toEqual([])
    expect(parser.push('\n')).toEqual([{ event: 'delta', data: '{"text":"Hola"}' }])
  })

  it('accepts CRLF line endings, even split between chunks', () => {
    const parser = createSseParser()
    expect(parser.push('event: reset\r')).toEqual([])
    expect(parser.push('\ndata: {}\r\n\r\n')).toEqual([{ event: 'reset', data: '{}' }])
  })

  it('joins multi-line data, ignores comments and defaults the event name', () => {
    const parser = createSseParser()
    expect(parser.push(': keep-alive\ndata: a\ndata: b\n\n')).toEqual([{ event: 'message', data: 'a\nb' }])
  })

  it('ignores blank lines without data', () => {
    const parser = createSseParser()
    expect(parser.push('\n\nevent: status\n\n')).toEqual([])
  })
})

describe('toAssistantEvent', () => {
  it('maps every contract event', () => {
    expect(toAssistantEvent({ event: 'status', data: '{"text":"Consultando"}' })).toEqual({ type: 'status', text: 'Consultando' })
    expect(toAssistantEvent({ event: 'delta', data: '{"text":"Hola"}' })).toEqual({ type: 'delta', text: 'Hola' })
    expect(toAssistantEvent({ event: 'reset', data: '{}' })).toEqual({ type: 'reset' })
    expect(toAssistantEvent({ event: 'reset', data: '' })).toEqual({ type: 'reset' })
    expect(toAssistantEvent({ event: 'done', data: '{"question_id":"q1","partial":true}' })).toEqual({
      type: 'done',
      questionId: 'q1',
      partial: true,
    })
    expect(toAssistantEvent({ event: 'done', data: '{"question_id":"q1"}' })).toEqual({ type: 'done', questionId: 'q1', partial: false })
    expect(toAssistantEvent({ event: 'error', data: '{"code":"session_expired","message":"Tu sesión venció."}' })).toEqual({
      type: 'error',
      code: 'session_expired',
      message: 'Tu sesión venció.',
    })
  })

  it('returns null for unknown events and malformed payloads', () => {
    expect(toAssistantEvent({ event: 'ping', data: '{}' })).toBeNull()
    expect(toAssistantEvent({ event: 'delta', data: 'not json' })).toBeNull()
    expect(toAssistantEvent({ event: 'delta', data: '{"text":3}' })).toBeNull()
    expect(toAssistantEvent({ event: 'error', data: '{"code":"x"}' })).toBeNull()
  })
})

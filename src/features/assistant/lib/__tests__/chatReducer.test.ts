import { describe, expect, it } from 'vitest'
import { chatReducer } from '../chatReducer'
import type { AssistantEvent, AssistantMessage, ChatMessage } from '../../types'

function started(): ChatMessage[] {
  return chatReducer([], { type: 'question-sent', userId: 'u1', assistantId: 'a1', text: '¿Dónde perdemos tiempo?' })
}

function apply(messages: ChatMessage[], ...events: AssistantEvent[]): ChatMessage[] {
  return events.reduce((acc, event) => chatReducer(acc, { type: 'event', assistantId: 'a1', event }), messages)
}

function answer(messages: ChatMessage[]): AssistantMessage {
  const last = messages[messages.length - 1]
  if (last.role !== 'assistant') throw new Error('last message is not the assistant')
  return last
}

describe('chatReducer', () => {
  it('adds the question and an empty streaming answer', () => {
    const messages = started()
    expect(messages[0]).toEqual({ id: 'u1', role: 'user', text: '¿Dónde perdemos tiempo?' })
    expect(answer(messages)).toMatchObject({ id: 'a1', text: '', state: 'streaming', status: null })
  })

  it('shows the status until text arrives, then accumulates deltas', () => {
    let messages = apply(started(), { type: 'status', text: 'Consultando LOOP…' })
    expect(answer(messages).status).toBe('Consultando LOOP…')
    messages = apply(messages, { type: 'delta', text: 'La sucursal ' }, { type: 'delta', text: 'Norte' })
    expect(answer(messages)).toMatchObject({ text: 'La sucursal Norte', status: null })
  })

  it('reset discards the draft of a turn that ended calling tools', () => {
    const messages = apply(
      started(),
      { type: 'delta', text: 'Voy a consultar…' },
      { type: 'reset' },
      { type: 'status', text: 'Consultando LOOP…' },
      { type: 'delta', text: 'Respuesta final' },
      { type: 'done', questionId: 'q1', partial: false }
    )
    expect(answer(messages)).toMatchObject({ text: 'Respuesta final', state: 'done' })
  })

  it('done marks partial answers', () => {
    const messages = apply(started(), { type: 'delta', text: 'x' }, { type: 'done', questionId: 'q1', partial: true })
    expect(answer(messages)).toMatchObject({ state: 'done', partial: true })
  })

  it('an error keeps the text already streamed', () => {
    const messages = apply(
      started(),
      { type: 'delta', text: 'parcial' },
      { type: 'error', code: 'system_unavailable', message: 'LOOP no responde.' }
    )
    expect(answer(messages)).toMatchObject({ text: 'parcial', state: 'error', error: 'LOOP no responde.' })
  })

  it('ignores events after the answer is closed', () => {
    let messages = apply(started(), { type: 'done', questionId: 'q1', partial: false })
    messages = apply(messages, { type: 'delta', text: 'tarde' })
    messages = chatReducer(messages, { type: 'failed', assistantId: 'a1', message: 'x' })
    expect(answer(messages)).toMatchObject({ text: '', state: 'done', error: null })
  })

  it('failed and cancelled close a streaming answer', () => {
    expect(answer(chatReducer(started(), { type: 'failed', assistantId: 'a1', message: 'Sin conexión' }))).toMatchObject({
      state: 'error',
      error: 'Sin conexión',
    })
    expect(answer(chatReducer(started(), { type: 'cancelled', assistantId: 'a1' })).state).toBe('cancelled')
  })

  it('drops events for an unknown message', () => {
    const messages = started()
    expect(chatReducer(messages, { type: 'event', assistantId: 'other', event: { type: 'delta', text: 'x' } })).toEqual(messages)
  })
})

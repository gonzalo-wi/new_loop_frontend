import { z } from 'zod'
import type { AssistantEvent } from '../types'

export type RawSseEvent = { event: string; data: string }

/**
 * Incremental parser for a text/event-stream body: chunks can split lines and events anywhere,
 * so the unfinished tail is kept until the next push.
 */
export function createSseParser() {
  let buffer = ''
  let event = ''
  let data: string[] = []

  function takeLine(line: string, out: RawSseEvent[]) {
    if (line === '') {
      if (data.length > 0) out.push({ event: event || 'message', data: data.join('\n') })
      event = ''
      data = []
      return
    }
    if (line.startsWith(':')) return
    const colon = line.indexOf(':')
    const field = colon === -1 ? line : line.slice(0, colon)
    let value = colon === -1 ? '' : line.slice(colon + 1)
    if (value.startsWith(' ')) value = value.slice(1)
    if (field === 'event') event = value
    else if (field === 'data') data.push(value)
  }

  return {
    push(chunk: string): RawSseEvent[] {
      buffer += chunk
      const out: RawSseEvent[] = []
      let newline = buffer.search(/\r\n|\r|\n/)
      while (newline !== -1) {
        const width = buffer.startsWith('\r\n', newline) ? 2 : 1
        // A lone \r at the very end may be the first half of \r\n: wait for the next chunk.
        if (buffer[newline] === '\r' && width === 1 && newline === buffer.length - 1) break
        takeLine(buffer.slice(0, newline), out)
        buffer = buffer.slice(newline + width)
        newline = buffer.search(/\r\n|\r|\n/)
      }
      return out
    },
  }
}

const textPayload = z.object({ text: z.string() })
const donePayload = z.object({ question_id: z.string(), partial: z.boolean().optional() })
const errorPayload = z.object({ code: z.string(), message: z.string() })

/** Turns a raw SSE event into a contract event; unknown or malformed events return null. */
export function toAssistantEvent(raw: RawSseEvent): AssistantEvent | null {
  let json: unknown
  try {
    json = raw.data === '' ? {} : JSON.parse(raw.data)
  } catch {
    return null
  }
  switch (raw.event) {
    case 'status': {
      const parsed = textPayload.safeParse(json)
      return parsed.success ? { type: 'status', text: parsed.data.text } : null
    }
    case 'delta': {
      const parsed = textPayload.safeParse(json)
      return parsed.success ? { type: 'delta', text: parsed.data.text } : null
    }
    case 'reset':
      return { type: 'reset' }
    case 'done': {
      const parsed = donePayload.safeParse(json)
      return parsed.success
        ? { type: 'done', questionId: parsed.data.question_id, partial: parsed.data.partial ?? false }
        : null
    }
    case 'error': {
      const parsed = errorPayload.safeParse(json)
      return parsed.success ? { type: 'error', ...parsed.data } : null
    }
    default:
      return null
  }
}

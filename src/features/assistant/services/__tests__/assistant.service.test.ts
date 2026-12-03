import { describe, expect, it } from 'vitest'
import { AssistantRequestError, streamChat } from '../assistant.service'
import type { AssistantEvent } from '../../types'

function streamResponse(chunks: string[], status = 200): Response {
  const encoder = new TextEncoder()
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      chunks.forEach((c) => controller.enqueue(encoder.encode(c)))
      controller.close()
    },
  })
  return new Response(body, { status, headers: { 'Content-Type': 'text/event-stream' } })
}

type Call = { url: string; init: RequestInit }

function fakeFetch(response: Response) {
  const calls: Call[] = []
  const fetchFn: typeof fetch = async (input, init) => {
    calls.push({ url: String(input), init: init ?? {} })
    return response
  }
  return { fetchFn, calls }
}

async function run(response: Response, token: string | null = 'jwt') {
  const { fetchFn, calls } = fakeFetch(response)
  const events: AssistantEvent[] = []
  await streamChat({ conversationId: 'c1', message: 'hola' }, token, (e) => events.push(e), new AbortController().signal, {
    fetchFn,
    baseUrl: '/assistant',
  })
  return { events, calls }
}

describe('streamChat', () => {
  it('posts the question with the bearer token and client header', async () => {
    const { calls } = await run(streamResponse(['event: done\ndata: {"question_id":"q"}\n\n']))
    expect(calls).toHaveLength(1)
    expect(calls[0].url).toBe('/assistant/chat')
    expect(calls[0].init.method).toBe('POST')
    expect(calls[0].init.headers).toMatchObject({ Authorization: 'Bearer jwt', 'X-Client-App': 'web' })
    expect(JSON.parse(String(calls[0].init.body))).toEqual({ conversation_id: 'c1', message: 'hola' })
  })

  it('emits events in order across chunk boundaries and stops at done', async () => {
    const { events } = await run(
      streamResponse([
        'event: status\ndata: {"text":"Consultando LOOP…"}\n\nevent: del',
        'ta\ndata: {"text":"Hola"}\n\n',
        'event: done\ndata: {"question_id":"q","partial":false}\n\n',
        'event: delta\ndata: {"text":"ignorado"}\n\n',
      ])
    )
    expect(events).toEqual([
      { type: 'status', text: 'Consultando LOOP…' },
      { type: 'delta', text: 'Hola' },
      { type: 'done', questionId: 'q', partial: false },
    ])
  })

  it('accepts a final event without its trailing blank line', async () => {
    const { events } = await run(streamResponse(['event: done\ndata: {"question_id":"q"}']))
    expect(events).toEqual([{ type: 'done', questionId: 'q', partial: false }])
  })

  it('emits stream_interrupted when the stream ends without done or error', async () => {
    const { events } = await run(streamResponse(['event: delta\ndata: {"text":"a medias"}\n\n']))
    expect(events.map((e) => e.type)).toEqual(['delta', 'error'])
    expect(events[1]).toMatchObject({ code: 'stream_interrupted' })
  })

  it('throws the host error code and message on a pre-stream error', async () => {
    const response = new Response(JSON.stringify({ code: 'daily_limit', message: 'Llegaste al límite de hoy.' }), { status: 429 })
    await expect(run(response)).rejects.toEqual(new AssistantRequestError(429, 'daily_limit', 'Llegaste al límite de hoy.'))
  })

  it('falls back to a generic message when the error body is not the contract', async () => {
    const error = await run(new Response('<html>Bad gateway</html>', { status: 502 })).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(AssistantRequestError)
    expect(error).toMatchObject({ status: 502, code: 'http_error' })
  })
})

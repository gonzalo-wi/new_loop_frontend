import { z } from 'zod'
import { ASSISTANT_BASE_URL, ASSISTANT_COPY } from '../constants'
import { createSseParser, toAssistantEvent } from '../lib/sseParser'
import type { AssistantEvent } from '../types'

export type ChatRequest = {
  conversationId: string
  message: string
}

/** The host refused the question before streaming (401, 403, 400, 409, 429, 503...). */
export class AssistantRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string
  ) {
    super(message)
    this.name = 'AssistantRequestError'
  }
}

const errorBody = z.object({ code: z.string(), message: z.string() })

async function toRequestError(response: Response): Promise<AssistantRequestError> {
  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    // Not JSON (e.g. an nginx error page): fall back to the generic message below.
  }
  const parsed = errorBody.safeParse(body)
  return parsed.success
    ? new AssistantRequestError(response.status, parsed.data.code, parsed.data.message)
    : new AssistantRequestError(response.status, 'http_error', ASSISTANT_COPY.connectionError)
}

type StreamDeps = {
  fetchFn?: typeof fetch
  baseUrl?: string
}

/**
 * Sends a question and calls onEvent for every streamed event. The axios client can't read a
 * streaming body, so this uses fetch and attaches the headers the axios interceptor would.
 * Resolves after a terminal event (done/error); if the stream ends without one, an error event is
 * emitted so the caller never waits forever.
 */
export async function streamChat(
  request: ChatRequest,
  token: string | null,
  onEvent: (event: AssistantEvent) => void,
  signal: AbortSignal,
  { fetchFn = fetch, baseUrl = ASSISTANT_BASE_URL }: StreamDeps = {}
): Promise<void> {
  const response = await fetchFn(`${baseUrl}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      'X-Client-App': 'web',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ conversation_id: request.conversationId, message: request.message }),
    signal,
  })

  if (!response.ok) throw await toRequestError(response)
  if (!response.body) throw new AssistantRequestError(response.status, 'http_error', ASSISTANT_COPY.connectionError)

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  const parser = createSseParser()
  let finished = false

  const handle = (chunk: string) => {
    for (const raw of parser.push(chunk)) {
      const event = toAssistantEvent(raw)
      if (!event || finished) continue
      onEvent(event)
      if (event.type === 'done' || event.type === 'error') finished = true
    }
  }

  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      handle(decoder.decode(value, { stream: true }))
      if (finished) break
    }
    // Flushes the decoder and a last event whose trailing blank line never arrived.
    if (!finished) handle(decoder.decode() + '\n\n')
  } finally {
    reader.releaseLock()
  }

  if (!finished) onEvent({ type: 'error', code: 'stream_interrupted', message: ASSISTANT_COPY.interrupted })
}

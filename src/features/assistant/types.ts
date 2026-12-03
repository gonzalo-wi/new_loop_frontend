// Mirrors the chat contract of the assistant host (assistant-platform, POST /chat).

export type AssistantEvent =
  | { type: 'status'; text: string }
  | { type: 'delta'; text: string }
  // The turn being streamed ended up calling tools: whatever was drafted is discarded.
  | { type: 'reset' }
  | { type: 'done'; questionId: string; partial: boolean }
  | { type: 'error'; code: string; message: string }

export type UserMessage = {
  id: string
  role: 'user'
  text: string
}

export type AssistantMessageState = 'streaming' | 'done' | 'error' | 'cancelled'

export type AssistantMessage = {
  id: string
  role: 'assistant'
  text: string
  state: AssistantMessageState
  status: string | null
  partial: boolean
  error: string | null
}

export type ChatMessage = UserMessage | AssistantMessage

export type ChatAction =
  | { type: 'question-sent'; userId: string; assistantId: string; text: string }
  | { type: 'event'; assistantId: string; event: AssistantEvent }
  | { type: 'failed'; assistantId: string; message: string }
  | { type: 'cancelled'; assistantId: string }

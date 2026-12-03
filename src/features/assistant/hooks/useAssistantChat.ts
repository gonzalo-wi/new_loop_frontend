import { useCallback, useEffect } from 'react'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { ASSISTANT_COPY, MAX_QUESTION_LENGTH } from '../constants'
import { newId } from '../lib/ids'
import { AssistantRequestError, streamChat } from '../services/assistant.service'
import { useAssistantStore } from '../store/assistant.store'

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

/** Keeps the thread bound to the logged-in user: another user on the same tab never sees it. */
export function useAssistantOwner() {
  const username = useAuthStore((s) => s.user?.username ?? null)
  const owner = useAssistantStore((s) => s.owner)
  const reset = useAssistantStore((s) => s.reset)

  useEffect(() => {
    if (owner !== username) reset(username)
  }, [owner, username, reset])
}

export function useAssistantChat() {
  const messages = useAssistantStore((s) => s.messages)
  const isStreaming = useAssistantStore((s) => s.inFlight !== null)
  const owner = useAssistantStore((s) => s.owner)
  const reset = useAssistantStore((s) => s.reset)

  const send = useCallback(async (input: string) => {
    const text = input.trim().slice(0, MAX_QUESTION_LENGTH)
    const store = useAssistantStore.getState()
    if (text === '' || store.inFlight) return

    const assistantId = newId()
    const controller = new AbortController()
    store.dispatch({ type: 'question-sent', userId: newId(), assistantId, text })
    store.setInFlight({ assistantId, controller })

    const { token, expireSession } = useAuthStore.getState()
    try {
      await streamChat(
        { conversationId: store.conversationId, message: text },
        token,
        (event) => {
          useAssistantStore.getState().dispatch({ type: 'event', assistantId, event })
          // LOOP rejected the forwarded token: same handling as a 401 anywhere else in the panel.
          if (event.type === 'error' && event.code === 'session_expired') expireSession()
        },
        controller.signal
      )
    } catch (error) {
      const { dispatch } = useAssistantStore.getState()
      if (isAbort(error)) {
        dispatch({ type: 'cancelled', assistantId })
      } else if (error instanceof AssistantRequestError) {
        if (error.status === 401) expireSession()
        dispatch({ type: 'failed', assistantId, message: error.message })
      } else {
        console.error('Assistant request failed', error)
        dispatch({ type: 'failed', assistantId, message: ASSISTANT_COPY.connectionError })
      }
    } finally {
      const current = useAssistantStore.getState()
      if (current.inFlight?.assistantId === assistantId) current.setInFlight(null)
    }
  }, [])

  const stop = useCallback(() => {
    useAssistantStore.getState().inFlight?.controller.abort()
  }, [])

  const newConversation = useCallback(() => {
    reset(owner)
  }, [reset, owner])

  return { messages, isStreaming, send, stop, newConversation }
}

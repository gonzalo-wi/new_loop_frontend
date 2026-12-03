import type { AssistantMessage, ChatAction, ChatMessage } from '../types'

function updateAssistant(
  messages: ChatMessage[],
  id: string,
  update: (message: AssistantMessage) => AssistantMessage
): ChatMessage[] {
  // Events for a message that is gone (conversation reset mid-stream) are dropped.
  return messages.map((m) => (m.role === 'assistant' && m.id === id ? update(m) : m))
}

function isOpen(message: AssistantMessage): boolean {
  return message.state === 'streaming'
}

export function chatReducer(messages: ChatMessage[], action: ChatAction): ChatMessage[] {
  switch (action.type) {
    case 'question-sent':
      return [
        ...messages,
        { id: action.userId, role: 'user', text: action.text },
        {
          id: action.assistantId,
          role: 'assistant',
          text: '',
          state: 'streaming',
          status: null,
          partial: false,
          error: null,
        },
      ]

    case 'event':
      return updateAssistant(messages, action.assistantId, (m) => {
        if (!isOpen(m)) return m
        const event = action.event
        switch (event.type) {
          case 'status':
            return { ...m, status: event.text }
          case 'delta':
            return { ...m, text: m.text + event.text, status: null }
          case 'reset':
            return { ...m, text: '' }
          case 'done':
            return { ...m, state: 'done', status: null, partial: event.partial }
          case 'error':
            return { ...m, state: 'error', status: null, error: event.message }
        }
      })

    case 'failed':
      return updateAssistant(messages, action.assistantId, (m) =>
        isOpen(m) ? { ...m, state: 'error', status: null, error: action.message } : m
      )

    case 'cancelled':
      return updateAssistant(messages, action.assistantId, (m) =>
        isOpen(m) ? { ...m, state: 'cancelled', status: null } : m
      )
  }
}

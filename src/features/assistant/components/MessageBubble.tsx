import { AlertCircle, Loader2 } from 'lucide-react'
import { ASSISTANT_COPY } from '../constants'
import type { AssistantMessage, ChatMessage } from '../types'
import { FormattedAnswer } from './FormattedAnswer'

function AssistantBubble({ message }: { message: AssistantMessage }) {
  const waiting = message.state === 'streaming' && message.text === ''

  return (
    <div className="max-w-[92%] space-y-2">
      {message.text !== '' && <FormattedAnswer text={message.text} />}

      {(waiting || message.status) && message.state === 'streaming' && (
        <p className="flex items-center gap-2 text-xs text-zinc-500" role="status">
          <Loader2 size={13} className="animate-spin" aria-hidden="true" />
          {message.status ?? ASSISTANT_COPY.thinking}
        </p>
      )}

      {message.state === 'done' && message.partial && (
        <p className="text-xs text-amber-700">{ASSISTANT_COPY.partial}</p>
      )}

      {message.state === 'cancelled' && <p className="text-xs text-zinc-400">{ASSISTANT_COPY.cancelled}</p>}

      {message.state === 'error' && message.error && (
        <p className="flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
          <AlertCircle size={14} className="mt-px shrink-0" aria-hidden="true" />
          {message.error}
        </p>
      )}
    </div>
  )
}

export function MessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-wrap rounded-xl rounded-br-sm bg-zinc-900 px-3.5 py-2 text-sm text-white">
          {message.text}
        </p>
      </div>
    )
  }
  return <AssistantBubble message={message} />
}

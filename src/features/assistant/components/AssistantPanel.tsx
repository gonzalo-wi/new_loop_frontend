import { useEffect, useRef } from 'react'
import { RotateCcw, Sparkles, X } from 'lucide-react'
import { useEscapeKey } from '@/shared/hooks/useEscapeKey'
import { ASSISTANT_COPY } from '../constants'
import { useAssistantChat } from '../hooks/useAssistantChat'
import { ChatInput } from './ChatInput'
import { MessageList } from './MessageList'
import { SuggestionChips } from './SuggestionChips'

// Non-modal on purpose: no backdrop and no focus trap, so the manager can keep reading the page
// behind while the answer streams.
export function AssistantPanel({ onClose }: { onClose: () => void }) {
  const { messages, isStreaming, send, stop, newConversation } = useAssistantChat()
  const inputRef = useRef<HTMLTextAreaElement>(null)
  useEscapeKey(onClose)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  return (
    <aside
      aria-label={ASSISTANT_COPY.title}
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md p-3"
    >
      <div className="flex h-full w-full animate-drawer-in flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg">
        <header className="flex items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white">
              <Sparkles size={15} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-zinc-900">{ASSISTANT_COPY.title}</h2>
              <p className="text-xs text-zinc-500">{ASSISTANT_COPY.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={newConversation}
              disabled={messages.length === 0}
              aria-label={ASSISTANT_COPY.newConversation}
              title={ASSISTANT_COPY.newConversation}
              className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:pointer-events-none disabled:opacity-40"
            >
              <RotateCcw size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={ASSISTANT_COPY.close}
              title={ASSISTANT_COPY.close}
              className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {messages.length === 0 ? <SuggestionChips onPick={send} /> : <MessageList messages={messages} />}
        </div>

        <div className="border-t border-zinc-100 p-3">
          <ChatInput ref={inputRef} isStreaming={isStreaming} onSend={send} onStop={stop} />
        </div>
      </div>
    </aside>
  )
}

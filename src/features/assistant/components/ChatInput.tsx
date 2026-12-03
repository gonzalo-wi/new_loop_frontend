import { forwardRef, useState, type KeyboardEvent } from 'react'
import { ArrowUp, Square } from 'lucide-react'
import { ASSISTANT_COPY, MAX_QUESTION_LENGTH } from '../constants'

type Props = {
  isStreaming: boolean
  onSend: (text: string) => void
  onStop: () => void
}

export const ChatInput = forwardRef<HTMLTextAreaElement, Props>(function ChatInput({ isStreaming, onSend, onStop }, ref) {
  const [text, setText] = useState('')
  const canSend = !isStreaming && text.trim() !== ''

  const submit = () => {
    if (!canSend) return
    onSend(text)
    setText('')
  }

  // Enter sends, Shift+Enter breaks the line (the usual chat convention).
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      className="flex items-end gap-2 rounded-xl border border-zinc-200 bg-white p-2 focus-within:border-zinc-400"
    >
      <label htmlFor="assistant-question" className="sr-only">
        {ASSISTANT_COPY.placeholder}
      </label>
      <textarea
        id="assistant-question"
        ref={ref}
        rows={2}
        value={text}
        maxLength={MAX_QUESTION_LENGTH}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={ASSISTANT_COPY.placeholder}
        className="max-h-32 min-h-[2.5rem] flex-1 resize-none bg-transparent px-1.5 py-1 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
      />
      {isStreaming ? (
        <button
          type="button"
          onClick={onStop}
          aria-label={ASSISTANT_COPY.stop}
          title={ASSISTANT_COPY.stop}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 transition-colors hover:bg-zinc-200"
        >
          <Square size={12} fill="currentColor" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="submit"
          disabled={!canSend}
          aria-label={ASSISTANT_COPY.send}
          title={ASSISTANT_COPY.send}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white transition-colors hover:bg-zinc-700 disabled:bg-zinc-200 disabled:text-zinc-400"
        >
          <ArrowUp size={15} aria-hidden="true" />
        </button>
      )}
    </form>
  )
})

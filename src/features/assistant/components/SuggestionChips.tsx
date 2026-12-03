import { Sparkles } from 'lucide-react'
import { ASSISTANT_COPY, ASSISTANT_SUGGESTIONS } from '../constants'

export function SuggestionChips({ onPick }: { onPick: (question: string) => void }) {
  return (
    <div className="flex h-full flex-col justify-end gap-4 pb-2">
      <div>
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
          <Sparkles size={16} aria-hidden="true" />
        </span>
        <h3 className="mt-3 text-sm font-semibold text-zinc-900">{ASSISTANT_COPY.emptyTitle}</h3>
        <p className="mt-1 text-sm text-zinc-500">{ASSISTANT_COPY.emptyHint}</p>
      </div>
      <ul className="space-y-2">
        {ASSISTANT_SUGGESTIONS.map((question) => (
          <li key={question}>
            <button
              type="button"
              onClick={() => onPick(question)}
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-left text-sm text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50"
            >
              {question}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

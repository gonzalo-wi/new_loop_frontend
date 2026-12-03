import { Sparkles } from 'lucide-react'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { ASSISTANT_COPY, ASSISTANT_ENABLED } from '../constants'
import { useAssistantOwner } from '../hooks/useAssistantChat'
import { useAssistantStore } from '../store/assistant.store'
import { AssistantPanel } from './AssistantPanel'

export function AssistantWidget() {
  if (!ASSISTANT_ENABLED) return null
  return <AdminAssistant />
}

// Hiding it is convenience, not security: the assistant host rejects every role but ADMIN.
function AdminAssistant() {
  useAssistantOwner()
  const isAdmin = useAuthStore((s) => s.user?.role === 'admin')
  const isOpen = useAssistantStore((s) => s.isOpen)
  const open = useAssistantStore((s) => s.open)
  const close = useAssistantStore((s) => s.close)

  if (!isAdmin) return null

  if (isOpen) return <AssistantPanel onClose={close} />

  return (
    <button
      type="button"
      onClick={open}
      aria-label={ASSISTANT_COPY.launcher}
      title={ASSISTANT_COPY.launcher}
      className="fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-zinc-900 text-white shadow-lg transition-transform hover:scale-105 hover:bg-zinc-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
    >
      <Sparkles size={18} aria-hidden="true" />
    </button>
  )
}

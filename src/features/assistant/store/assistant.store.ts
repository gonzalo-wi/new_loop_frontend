import { create } from 'zustand'
import { chatReducer } from '../lib/chatReducer'
import { newId } from '../lib/ids'
import type { ChatAction, ChatMessage } from '../types'

// Not persisted on purpose: a reload starts a clean conversation, and the host forgets threads at
// midnight anyway. Living outside the panel keeps the thread while the user navigates.
type AssistantState = {
  isOpen: boolean
  owner: string | null
  conversationId: string
  messages: ChatMessage[]
  // The answer being streamed, with the controller that can stop it.
  inFlight: { assistantId: string; controller: AbortController } | null
  open: () => void
  close: () => void
  dispatch: (action: ChatAction) => void
  setInFlight: (inFlight: AssistantState['inFlight']) => void
  // Aborts any answer in progress and starts an empty thread for this user.
  reset: (owner: string | null) => void
}

export const useAssistantStore = create<AssistantState>()((set, get) => ({
  isOpen: false,
  owner: null,
  conversationId: newId(),
  messages: [],
  inFlight: null,

  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  dispatch: (action) => set((s) => ({ messages: chatReducer(s.messages, action) })),
  setInFlight: (inFlight) => set({ inFlight }),
  reset: (owner) => {
    get().inFlight?.controller.abort()
    set({ owner, conversationId: newId(), messages: [], inFlight: null })
  },
}))

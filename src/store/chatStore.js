import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

const DEFAULT_MODEL = 'qwen-vl-max-latest'
const DEFAULT_MODELS = [
  { value: 'qwen-vl-max-latest', label: 'Qwen VL Max' },
  { value: 'qwen-plus-latest', label: 'Qwen Plus' },
  { value: 'qwen-turbo-latest', label: 'Qwen Turbo' },
]

function createSession(model = DEFAULT_MODEL) {
  const id = `session_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  return {
    id,
    title: '新会话',
    model,
    messages: [],
    updatedAt: Date.now(),
  }
}

function normalizeSessions(sessions) {
  if (!Array.isArray(sessions) || sessions.length === 0) {
    return [createSession()]
  }
  return sessions.map((session) => ({
    id: session.id || createSession().id,
    title: session.title || '新会话',
    model: session.model || DEFAULT_MODEL,
    messages: Array.isArray(session.messages) ? session.messages : [],
    updatedAt: session.updatedAt || Date.now(),
  }))
}

function deriveTitleFromMessage(content) {
  const clean = (content || '').replace(/\s+/g, ' ').trim()
  if (!clean) return '新会话'
  return clean.length > 18 ? `${clean.slice(0, 18)}...` : clean
}

export const useChatStore = create(
  persist(
    (set) => ({
      isHydrated: false,
      theme: 'dark',
      inputValue: '',
      pendingImages: [],
      isRequesting: false,
      models: DEFAULT_MODELS,
      sessions: [createSession()],
      currentSessionId: '',

      setHydrated: (value) => set({ isHydrated: value }),

      setTheme: (theme) => set({ theme: theme === 'light' ? 'light' : 'dark' }),
      toggleTheme: () => set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),

      setInputValue: (value) => set({ inputValue: value }),

      setIsRequesting: (value) => set({ isRequesting: Boolean(value) }),

      setPendingImages: (updater) =>
        set((state) => {
          const next = typeof updater === 'function' ? updater(state.pendingImages) : updater
          return { pendingImages: Array.isArray(next) ? next.slice(0, 4) : [] }
        }),

      createSession: () =>
        set((state) => {
          const next = createSession()
          return {
            sessions: [next, ...state.sessions],
            currentSessionId: next.id,
            inputValue: '',
            pendingImages: [],
          }
        }),

      switchSession: (sessionId) =>
        set((state) => {
          if (!state.sessions.some((item) => item.id === sessionId)) return state
          return {
            currentSessionId: sessionId,
            inputValue: '',
            pendingImages: [],
          }
        }),

      removeSession: (sessionId) =>
        set((state) => {
          if (state.sessions.length === 1) return state
          const sessions = state.sessions.filter((item) => item.id !== sessionId)
          const fallbackId = sessions[0]?.id || ''
          return {
            sessions,
            currentSessionId:
              state.currentSessionId === sessionId ? fallbackId : state.currentSessionId,
            inputValue: '',
            pendingImages: [],
          }
        }),

      clearCurrentSession: () =>
        set((state) => ({
          sessions: state.sessions.map((session) =>
            session.id === state.currentSessionId
              ? { ...session, messages: [], title: '新会话', updatedAt: Date.now() }
              : session,
          ),
          inputValue: '',
          pendingImages: [],
        })),

      setCurrentModel: (model) =>
        set((state) => ({
          sessions: state.sessions.map((session) =>
            session.id === state.currentSessionId
              ? { ...session, model, updatedAt: Date.now() }
              : session,
          ),
        })),

      appendMessages: (sessionId, newMessages) =>
        set((state) => ({
          sessions: state.sessions.map((session) => {
            if (session.id !== sessionId) return session
            const merged = session.messages.concat(newMessages)
            const firstUser = merged.find((item) => item.role === 'user')
            return {
              ...session,
              messages: merged,
              title: deriveTitleFromMessage(firstUser?.content),
              updatedAt: Date.now(),
            }
          }),
        })),

      appendAssistantChunk: (sessionId, assistantId, text) =>
        set((state) => ({
          sessions: state.sessions.map((session) => {
            if (session.id !== sessionId) return session
            return {
              ...session,
              updatedAt: Date.now(),
              messages: session.messages.map((item) =>
                item.id === assistantId && item.role === 'assistant'
                  ? { ...item, content: (item.content || '') + text }
                  : item,
              ),
            }
          }),
        })),

      updateAssistantMessage: (sessionId, assistantId, updater) =>
        set((state) => ({
          sessions: state.sessions.map((session) => {
            if (session.id !== sessionId) return session
            return {
              ...session,
              updatedAt: Date.now(),
              messages: session.messages.map((item) => {
                if (item.id !== assistantId || item.role !== 'assistant') return item
                return { ...item, content: updater(item.content || '') }
              }),
            }
          }),
        })),

      ensureCurrentSession: () =>
        set((state) => {
          const sessions = normalizeSessions(state.sessions)
          const hasCurrent = sessions.some((item) => item.id === state.currentSessionId)
          return {
            sessions,
            currentSessionId: hasCurrent ? state.currentSessionId : sessions[0].id,
          }
        }),
    }),
    {
      name: 'LINGXI_CHAT_STATE',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        theme: state.theme,
        sessions: state.sessions,
        currentSessionId: state.currentSessionId,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true)
        state?.ensureCurrentSession()
      },
    },
  ),
)

export const getCurrentSession = (state) =>
  state.sessions.find((item) => item.id === state.currentSessionId) || state.sessions[0] || null

import { useMemo } from 'react'
import { useChatStore } from '../store/chatStore'

function SessionPanel({
  sessions,
  currentSessionId,
  currentModel,
  onCreateSession,
  onSwitchSession,
  onRemoveSession,
  onSetModel,
  onToggleTheme,
  isDark,
}) {
  const models = useChatStore((state) => state.models)

  const sortedSessions = useMemo(
    () => [...sessions].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)),
    [sessions],
  )

  return (
    <aside className="w-full shrink-0 rounded-3xl border border-slate-200/80 bg-white/85 p-3 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/70 md:w-72 md:p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide text-slate-700 dark:text-slate-300">会话</h2>
        <button
          type="button"
          onClick={onCreateSession}
          className="rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-sky-600"
        >
          新建
        </button>
      </div>

      <div className="mb-3 flex items-center gap-2">
        <label htmlFor="model-picker" className="text-xs text-slate-500 dark:text-slate-400">
          模型
        </label>
        <select
          id="model-picker"
          value={currentModel}
          onChange={(e) => onSetModel(e.target.value)}
          className="flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none ring-sky-500/40 focus:ring-2 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
        >
          {models.map((model) => (
            <option key={model.value} value={model.value}>
              {model.label}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleTheme}
          className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-600 transition hover:border-sky-300 dark:border-slate-600 dark:text-slate-300"
        >
          {isDark ? '切换浅色' : '切换深色'}
        </button>
      </div>

      <div className="custom-scrollbar flex gap-2 overflow-x-auto pb-1 md:max-h-[calc(100vh-18rem)] md:flex-col md:overflow-y-auto md:overflow-x-hidden md:pb-0">
        {sortedSessions.map((session) => {
          const active = session.id === currentSessionId
          return (
            <div
              key={session.id}
              className={`group min-w-[11rem] rounded-2xl border p-3 transition md:min-w-0 ${
                active
                  ? 'border-sky-400 bg-sky-50 dark:border-sky-500 dark:bg-sky-500/10'
                  : 'border-slate-200 bg-white/80 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/70'
              }`}
            >
              <button
                type="button"
                onClick={() => onSwitchSession(session.id)}
                className="w-full text-left"
              >
                <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">{session.title}</p>
                <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {session.messages.length ? `${session.messages.length} 条消息` : '暂无消息'}
                </p>
              </button>

              {sessions.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemoveSession(session.id)}
                  className="mt-2 text-[11px] text-slate-400 transition hover:text-red-500"
                >
                  删除会话
                </button>
              )}
            </div>
          )
        })}
      </div>
    </aside>
  )
}

export default SessionPanel

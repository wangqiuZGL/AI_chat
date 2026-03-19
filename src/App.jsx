import { useEffect, useMemo, useRef } from 'react'
import WelcomeSection from './components/WelcomeSection'
import QuickActions from './components/QuickActions'
import InputBar from './components/InputBar'
import ChatHistory from './components/ChatHistory'
import SessionPanel from './components/SessionPanel'
import { getCurrentSession, useChatStore } from './store/chatStore'

function App() {
  const theme = useChatStore((state) => state.theme)
  const inputValue = useChatStore((state) => state.inputValue)
  const pendingImages = useChatStore((state) => state.pendingImages)
  const isRequesting = useChatStore((state) => state.isRequesting)
  const isHydrated = useChatStore((state) => state.isHydrated)
  const sessions = useChatStore((state) => state.sessions)
  const currentSessionId = useChatStore((state) => state.currentSessionId)
  const setInputValue = useChatStore((state) => state.setInputValue)
  const setPendingImages = useChatStore((state) => state.setPendingImages)
  const setIsRequesting = useChatStore((state) => state.setIsRequesting)
  const createSession = useChatStore((state) => state.createSession)
  const switchSession = useChatStore((state) => state.switchSession)
  const removeSession = useChatStore((state) => state.removeSession)
  const clearCurrentSession = useChatStore((state) => state.clearCurrentSession)
  const setCurrentModel = useChatStore((state) => state.setCurrentModel)
  const appendMessages = useChatStore((state) => state.appendMessages)
  const appendAssistantChunk = useChatStore((state) => state.appendAssistantChunk)
  const updateAssistantMessage = useChatStore((state) => state.updateAssistantMessage)
  const toggleTheme = useChatStore((state) => state.toggleTheme)
  const ensureCurrentSession = useChatStore((state) => state.ensureCurrentSession)

  const abortRef = useRef(null)
  const activeRequestRef = useRef({ sessionId: '', assistantId: '' })
  const queuedRef = useRef('')
  const typingTimerRef = useRef(null)

  const currentSession = useMemo(
    () => getCurrentSession({ sessions, currentSessionId }),
    [sessions, currentSessionId],
  )
  const messages = currentSession?.messages || []
  const started = messages.length > 0

  const quickActions = [
    '我是一名前端开发初学者，如何提升相关技能？',
    '有哪些新颖的生日礼物适合送朋友？',
    '准备在家里办一个大型家庭聚会，帮我计划。',
    '带小朋友去野餐，有什么好玩的活动建议吗？',
  ]

  const BAILIAN_ENDPOINT = 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions'
  const KEY_STORAGE = 'LINGXI_API_KEY'

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    ensureCurrentSession()
  }, [ensureCurrentSession])


  function getApiKey() {
    let key = localStorage.getItem(KEY_STORAGE)
    if (!key) {
      key = window.prompt('请输入阿里云百炼 API Key（仅本地保存）', '')
      if (key && key.trim()) {
        localStorage.setItem(KEY_STORAGE, key.trim())
      }
    }
    return (key || '').trim()
  }

  function buildApiMessages(nextMessages) {
    return [
      {
        role: 'system',
        content: '你是灵犀助手，请用简体中文回答，使用清晰 Markdown。',
      },
      ...nextMessages.map((m) => {
        if (m.role === 'assistant') {
          return { role: 'assistant', content: m.content }
        }

        if (m.images && m.images.length) {
          const content = []
          content.push({ type: 'text', text: m.content || '请结合图片进行回答。' })
          m.images.forEach((img) => {
            content.push({ type: 'image_url', image_url: { url: img.dataUrl } })
          })
          return { role: 'user', content }
        }
        return { role: 'user', content: m.content }
      }),
    ]
  }

  function extractDeltaText(delta) {
    if (typeof delta === 'string') return delta
    if (Array.isArray(delta)) {
      return delta
        .filter((part) => part.type === 'text' && part.text)
        .map((part) => part.text)
        .join('')
    }
    return ''
  }

  async function streamAssistantReply(nextMessages, model, onDelta) {
    const apiKey = getApiKey()
    if (!apiKey) {
      throw new Error('未提供 API Key')
    }

    const controller = new AbortController()
    abortRef.current = controller

    const response = await fetch(BAILIAN_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + apiKey,
      },
      body: JSON.stringify({
        model,
        stream: true,
        messages: buildApiMessages(nextMessages),
      }),
      signal: controller.signal,
    })

    if (!response.ok) {
      let msg = response.status + ' ' + response.statusText
      try {
        const data = await response.json()
        msg = data.error?.message || msg
      } catch {
        // Keep HTTP status text when JSON parsing fails.
      }
      throw new Error(msg)
    }

    if (!response.body) {
      throw new Error('接口未返回可读流')
    }
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const chunks = buffer.split('\n\n')
      buffer = chunks.pop() || ''
      chunks.forEach((chunk) => {
        chunk.split('\n').forEach((line) => {
          const trimmed = line.trim()
          if (!trimmed.startsWith('data:')) return

          const data = trimmed.slice(5).trim()
          if (!data || data === '[DONE]') return

          try {
            const json = JSON.parse(data)
            const delta = json.choices?.[0]?.delta?.content
            const text = extractDeltaText(delta)
            if (text) onDelta(text)
          } catch {
            // Ignore malformed SSE chunk.
          }
        })
      })
    }
  }

  async function filesToDataURLs(fileList) {
    const selected = Array.from(fileList)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, 4)
    const list = await Promise.all(
      selected.map(
        (file) =>
          new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve({ name: file.name, dataUrl: reader.result })
            reader.onerror = () => reject(new Error('图片读取失败'))
            reader.readAsDataURL(file)
          }),
      ),
    )
    return list
  }

  async function handleAddImages(fileList) {
    if (!fileList || !fileList.length) return
    const list = await filesToDataURLs(fileList)
    setPendingImages((prev) => prev.concat(list).slice(0, 4))
  }

  function handleRemoveImage(index) {
    setPendingImages((prev) => prev.filter((_, i) => i !== index))
  }

  function stopTyping() {
    if (typingTimerRef.current) {
      clearInterval(typingTimerRef.current)
      typingTimerRef.current = null
    }
    if (!queuedRef.current) return
    const rest = queuedRef.current
    queuedRef.current = ''
    const { sessionId, assistantId } = activeRequestRef.current
    if (!sessionId || !assistantId) return
    appendAssistantChunk(sessionId, assistantId, rest)
  }

  function startTyping() {
    if (typingTimerRef.current) return
    typingTimerRef.current = setInterval(() => {
      if (!queuedRef.current.length) {
        if (!useChatStore.getState().isRequesting) {
          clearInterval(typingTimerRef.current)
          typingTimerRef.current = null
        }
        return
      }

      const step = Math.max(1, Math.min(6, Math.ceil(queuedRef.current.length / 14)))
      const piece = queuedRef.current.slice(0, step)
      queuedRef.current = queuedRef.current.slice(step)

      const { sessionId, assistantId } = activeRequestRef.current
      if (!sessionId || !assistantId) return
      appendAssistantChunk(sessionId, assistantId, piece)
    }, 22)
  }

  async function sendMessage(textOverride) {
    if (useChatStore.getState().isRequesting) return

    const text = (typeof textOverride === 'string' ? textOverride : inputValue).trim()
    if (!text && pendingImages.length === 0) return

    const session = getCurrentSession(useChatStore.getState())
    if (!session) return

    const now = Date.now()

    const userMessage = {
      id: `${now}_user`,
      role: 'user',
      content: text || '请根据图片回答',
      images: pendingImages,
    }

    const assistantId = `${now}_assistant`
    const nextMessages = [...session.messages, userMessage]

    activeRequestRef.current = { sessionId: session.id, assistantId }

    appendMessages(session.id, [
      userMessage,
      { id: assistantId, role: 'assistant', content: '', images: [] },
    ])
    setInputValue('')
    setPendingImages([])
    setIsRequesting(true)
    queuedRef.current = ''

    try {
      await streamAssistantReply(nextMessages, session.model, (chunk) => {
        queuedRef.current += chunk
        startTyping()
      })

      stopTyping()
      updateAssistantMessage(session.id, assistantId, (content) =>
        content ? content : '模型没有返回内容。',
      )
    } catch (err) {
      stopTyping()
      const message = err?.name === 'AbortError' ? '已停止生成。' : '请求失败：' + (err.message || '未知错误')

      const targetSession = getCurrentSession(useChatStore.getState())
      const target = targetSession?.messages?.find((m) => m.id === assistantId)
      if (!(err?.name === 'AbortError' && target?.content)) {
        updateAssistantMessage(session.id, assistantId, () => message)
      }
    } finally {
      setIsRequesting(false)
      abortRef.current = null
      activeRequestRef.current = { sessionId: '', assistantId: '' }
    }
  }

  function handlePick(text) {
    sendMessage(text)
  }

  function handleStop() {
    abortRef.current?.abort()
  }

  function handleClear() {
    abortRef.current?.abort()
    if (typingTimerRef.current) {
      clearInterval(typingTimerRef.current)
      typingTimerRef.current = null
    }
    queuedRef.current = ''
    clearCurrentSession()
    setIsRequesting(false)
  }

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
      if (typingTimerRef.current) {
        clearInterval(typingTimerRef.current)
      }
    }
  }, [])

  const canSend = inputValue.trim().length > 0 || pendingImages.length > 0

  if (!isHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600 dark:bg-wps-dark dark:text-slate-300">
        正在加载历史会话...
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100/80 text-slate-900 transition-colors duration-300 dark:bg-wps-dark dark:text-slate-100">
      <div className="pointer-events-none absolute inset-0 -z-0 bg-[radial-gradient(circle_at_15%_20%,rgba(56,189,248,0.18),transparent_38%),radial-gradient(circle_at_85%_10%,rgba(59,130,246,0.14),transparent_40%),radial-gradient(circle_at_50%_100%,rgba(14,165,233,0.18),transparent_42%)]" />

      <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-4 p-3 md:flex-row md:gap-5 md:p-5">
        <SessionPanel
          sessions={sessions}
          currentSessionId={currentSessionId}
          currentModel={currentSession?.model || ''}
          onCreateSession={createSession}
          onSwitchSession={switchSession}
          onRemoveSession={removeSession}
          onSetModel={setCurrentModel}
          onToggleTheme={toggleTheme}
          isDark={theme === 'dark'}
        />

        <section className="flex min-h-[calc(100vh-1.5rem)] flex-1 flex-col rounded-3xl border border-slate-200/70 bg-white/85 p-4 shadow-xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/70 md:min-h-[calc(100vh-2.5rem)] md:p-6">
          {!started && <WelcomeSection />}
          {!started && <QuickActions actions={quickActions} onPick={handlePick} />}
          {started && <ChatHistory messages={messages} isStreaming={isRequesting} />}

          <InputBar
            value={inputValue}
            onChange={setInputValue}
            onSubmit={() => sendMessage()}
            pendingImages={pendingImages}
            onAddImages={handleAddImages}
            onRemoveImage={handleRemoveImage}
            isRequesting={isRequesting}
            onStop={handleStop}
            onClear={handleClear}
            canSend={canSend}
          />
        </section>
      </main>
    </div>
  )
}

export default App
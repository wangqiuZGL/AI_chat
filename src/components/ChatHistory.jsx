import { useEffect, useMemo, useRef, useState } from 'react'
import hljs from 'highlight.js'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

function ChatHistory({ messages, isStreaming }) {
  const bottomRef = useRef(null)
  const sectionRef = useRef(null)
  const [previewSrc, setPreviewSrc] = useState('')
  const [showBackToBottom, setShowBackToBottom] = useState(false)
  const stickToBottomRef = useRef(true)

  const normalized = useMemo(() => messages, [messages])

  useEffect(() => {
    const container = sectionRef.current
    if (!container) return

    function onScroll() {
      const threshold = 96
      const nearBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight < threshold
      stickToBottomRef.current = nearBottom
      setShowBackToBottom(!nearBottom)
    }

    container.addEventListener('scroll', onScroll)
    onScroll()
    return () => container.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!normalized.length) return

    const forceFollow = normalized[normalized.length - 1]?.role === 'user'
    if (stickToBottomRef.current || forceFollow) {
      bottomRef.current?.scrollIntoView({
        behavior: isStreaming ? 'auto' : 'smooth',
        block: 'end',
      })
    }
  }, [normalized, isStreaming])

  useEffect(() => {
    const container = sectionRef.current
    if (!container) return
    container.querySelectorAll('pre code').forEach((codeEl) => {
      hljs.highlightElement(codeEl)
    })
  }, [normalized])

  useEffect(() => {
    if (previewSrc) {
      document.body.classList.add('overflow-hidden')
    } else {
      document.body.classList.remove('overflow-hidden')
    }
    return () => document.body.classList.remove('overflow-hidden')
  }, [previewSrc])

    if (!messages.length) return null

  return (
    <>
      <section ref={sectionRef} className="custom-scrollbar mb-4 w-full flex-1 space-y-6 overflow-y-auto pr-1">
        {normalized.map((msg) => (
          <div
            key={msg.id}
            className={msg.role === 'user' ? 'flex justify-end animate-fade-in' : 'flex gap-4 animate-fade-in'}
          >
            {msg.role === 'assistant' ? (
              <>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-blue-500">
                  <span className="text-[10px] font-bold text-white">LX</span>
                </div>
                <div className="max-w-[90%] flex-1 space-y-2">
                  <div className="markdown-body text-slate-700 dark:text-slate-300">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      skipHtml
                      components={{
                        a: ({ ...props }) => (
                          <a
                            {...props}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="text-sky-600 underline decoration-sky-300 underline-offset-2 dark:text-sky-400"
                          />
                        ),
                      }}
                    >
                      {msg.content || '...'}
                    </ReactMarkdown>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex max-w-[80%] flex-col items-end gap-2">
                <div className="rounded-2xl rounded-br-md bg-slate-700/95 px-4 py-3 text-white shadow-sm">
                  <div className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                    {msg.content}
                  </div>
                </div>
                {msg.images && msg.images.length > 0 && (
                  <div className="max-w-[80%]">
                    <div className="flex flex-wrap justify-end gap-2">
                      {msg.images.map((img, idx) => (
                        <button
                          key={img.name + idx}
                          type="button"
                          onClick={() => setPreviewSrc(img.dataUrl)}
                          className="block overflow-hidden rounded-[1.4rem] border border-slate-700/80 shadow-sm dark:border-slate-600/70"
                        >
                          <img
                            src={img.dataUrl}
                            alt="上传图片"
                            className="block h-auto max-h-[18rem] w-auto max-w-[22rem] bg-slate-900/30 object-contain"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        <div ref={bottomRef} />
      </section>

      <div className={`pointer-events-none sticky bottom-2 z-10 flex justify-center ${showBackToBottom ? '' : 'hidden'}`}>
        <button
          type="button"
          onClick={() => {
            stickToBottomRef.current = true
            bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
          }}
          className="pointer-events-auto rounded-full bg-slate-900/85 px-3 py-1.5 text-xs text-white shadow-lg"
        >
          回到底部
        </button>
      </div>

      <div className={`fixed inset-0 z-50 items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm ${previewSrc ? 'flex' : 'hidden'}`}>
        <button
          type="button"
          className="absolute inset-0"
          aria-label="关闭图片预览"
          onClick={() => setPreviewSrc('')}
        />
        <div className="relative flex w-full max-w-4xl items-center justify-center pointer-events-none">
          <img
            src={previewSrc}
            alt="大图预览"
            className="pointer-events-auto max-h-[82vh] max-w-full rounded-3xl shadow-2xl"
          />
          <button
            type="button"
            className="pointer-events-auto absolute right-3 top-3 h-10 w-10 rounded-full bg-black/60 text-lg text-white"
            aria-label="关闭图片预览"
            onClick={() => setPreviewSrc('')}
          >
            ×
          </button>
        </div>
      </div>
    </>
  )
}

export default ChatHistory
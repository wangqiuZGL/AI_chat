
import { useEffect, useRef } from 'react'

function InputBar({
  value,
  onChange,
  onSubmit,
  pendingImages,
  onAddImages,
  onRemoveImage,
  isRequesting,
  onStop,
  onClear,
  canSend,
}) {
  const textareaRef = useRef(null)
  const fileInputRef = useRef(null)

  async function handleFileChange(e) {
    if (e.target.files && e.target.files.length) {
      await onAddImages(e.target.files)
    }
    e.target.value = ''
  }


  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`
  }, [value])

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      onSubmit()
    }
  }

  return (
    <footer className="mt-auto space-y-2 pt-3">
      <div className="relative rounded-2xl border border-slate-200 bg-white p-2 shadow-xl ring-wps-blue/50 transition-all focus-within:ring-2 dark:border-slate-700 dark:bg-wps-input">
        <div className="flex items-end gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />

        <button
          type="button"
          onClick={() => fileInputRef.current && fileInputRef.current.click()}
          disabled={isRequesting}
          title="上传文件"
          className="p-2 text-slate-400 transition-colors hover:text-wps-blue disabled:cursor-not-allowed disabled:opacity-50"
        >
          <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
          </svg>
        </button>

        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onKeyDown={handleKeyDown}
          onChange={(e) => onChange(e.target.value)}
          placeholder="有问题尽管问我（Enter 发送，Shift+Enter 换行）"
          className="max-h-36 flex-1 resize-none border-none bg-transparent py-2 text-slate-700 outline-none placeholder:text-slate-400 focus:ring-0 dark:text-slate-200"
        />

          <div className="flex items-center gap-1">
            <div className={`pending-image-strip ${pendingImages.length ? '' : 'hidden'}`}>
              {pendingImages.map((img, idx) => (
                <div key={img.name + idx} className="relative shrink-0">
                  <button type="button" className="image-thumb-btn" aria-label="预览待发送图片">
                    <img src={img.dataUrl} alt="预览" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveImage(idx)}
                    className="image-thumb-remove"
                    aria-label="移除图片"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={onClear}
              title="清空对话"
              className="p-2 text-slate-400 transition-colors hover:text-red-500"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>

            {!isRequesting && (
              <button
                type="button"
                onClick={onSubmit}
                disabled={!canSend}
                title="发送"
                className="ml-1 rounded-xl bg-wps-blue p-2 text-white shadow-lg transition-all hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
                </svg>
              </button>
            )}

            {isRequesting && (
              <button
                type="button"
                onClick={onStop}
                title="停止生成"
                className="ml-1 rounded-xl bg-red-500 p-2 text-white shadow-lg transition-all hover:bg-red-600"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <rect x="7" y="7" width="10" height="10" rx="1.5" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="text-center text-[10px] text-slate-400 dark:text-slate-500">
        内容由 AI 大模型生成，请仔细甄别
      </p>
    </footer>
  )
}

export default InputBar
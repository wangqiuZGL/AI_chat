function QuickActions({ actions, onPick }) {
  const iconStyles = [
    'bg-blue-500/10 text-blue-500',
    'bg-green-500/10 text-green-500',
    'bg-orange-500/10 text-orange-500',
    'bg-purple-500/10 text-purple-500',
  ]

  const icons = [
    <svg key="code" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
    </svg>,
    <svg key="idea" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
    </svg>,
    <svg key="calendar" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>,
    <svg key="smile" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>,
  ]

  return (
    <section className="mb-24 grid w-full grid-cols-1 gap-4 animate-fade-in md:grid-cols-4">
      {actions.map((item, idx) => (
        <button
          key={item}
          type="button"
          onClick={() => onPick(item)}
          className="group relative flex h-44 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all hover:border-wps-blue dark:border-slate-800 dark:bg-wps-card"
        >
          <span className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item}</span>
          <span className={`self-end rounded-xl p-2 ${iconStyles[idx % iconStyles.length]}`}>{icons[idx % icons.length]}</span>
        </button>
      ))}
    </section>
  )
}

export default QuickActions
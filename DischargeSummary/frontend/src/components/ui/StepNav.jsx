import { CheckCircle2 } from 'lucide-react'
import { useFormCtx } from '../../context/FormContext'

export default function StepNav() {
  const { step, goTo, admissionId, steps } = useFormCtx()

  return (
    <aside className="w-60 shrink-0 bg-white border-r border-gray-200 min-h-screen px-4 py-6">
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1 px-2">
        Discharge Summary
      </p>
      <p className="text-[10px] text-gray-500 px-2 mb-4 leading-snug">
        13 sections · clinical documentation
      </p>
      <nav className="space-y-0.5">
        {steps.map((s) => {
          const done    = admissionId ? true : s.id < step
          const active  = s.id === step
          const locked  = s.id > 1 && !admissionId

          return (
            <button
              key={s.id}
              disabled={locked}
              onClick={() => !locked && goTo(s.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors text-left
                ${active  ? 'bg-blue-50 text-blue-700 font-medium' : ''}
                ${done    ? 'text-gray-600 hover:bg-gray-50' : ''}
                ${!active && !done ? 'text-gray-400' : ''}
                ${locked  ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}
              `}
            >
              <span className={`flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold shrink-0
                ${active ? 'bg-blue-600 text-white' : ''}
                ${done   ? 'bg-green-500 text-white' : ''}
                ${!active && !done ? 'bg-gray-200 text-gray-500' : ''}
              `}>
                {done ? <CheckCircle2 size={12} /> : s.id}
              </span>
              <span className="leading-tight">{s.label}</span>
            </button>
          )
        })}
      </nav>
    </aside>
  )
}

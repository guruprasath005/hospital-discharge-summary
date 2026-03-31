import { useFormCtx } from '../../context/FormContext'
import { Loader2 } from 'lucide-react'

export default function StepActions({ loading, onSave, saveLabel = 'Save & Continue' }) {
  const { step, prev, steps } = useFormCtx()
  const isLast = step === steps.length

  return (
    <div className="flex items-center justify-between pt-4 border-t border-gray-100 mt-6">
      <button type="button" onClick={prev} disabled={step === 1} className="btn-secondary">
        ← Back
      </button>
      <button
        type="button"
        onClick={onSave}
        disabled={loading}
        className="btn-primary flex items-center gap-2"
      >
        {loading && <Loader2 size={14} className="animate-spin" />}
        {isLast ? 'Finish & Generate PDF' : saveLabel}
      </button>
    </div>
  )
}

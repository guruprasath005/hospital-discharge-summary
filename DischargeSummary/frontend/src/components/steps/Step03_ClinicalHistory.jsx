import { useForm } from 'react-hook-form'
import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { PlusCircle, X } from 'lucide-react'
import { Field, Input, Select, Textarea } from '../ui/Field'
import StepActions from '../ui/StepActions'
import { clinicalHistoryApi } from '../../api/client'
import { useFormCtx } from '../../context/FormContext'

const YNE = ['Yes', 'No', 'Ex']

function TagInput({ label, value = [], onChange }) {
  const [input, setInput] = useState('')
  const add = () => { if (input.trim()) { onChange([...value, input.trim()]); setInput('') } }
  const remove = (i) => onChange(value.filter((_, idx) => idx !== i))
  return (
    <div>
      <label className="field-label">{label}</label>
      <div className="flex flex-wrap gap-1 mb-2">
        {value.map((v, i) => (
          <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full">
            {v} <button type="button" onClick={() => remove(i)}><X size={10} /></button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())}
          placeholder="Type and press Enter" className="field-input flex-1" />
        <button type="button" onClick={add} className="btn-secondary flex items-center gap-1 text-xs px-2"><PlusCircle size={12} /> Add</button>
      </div>
    </div>
  )
}

export default function Step03() {
  const { next, admissionId } = useFormCtx()
  const [loading, setLoading] = useState(false)
  const [pastMedical,  setPastMedical]  = useState([])
  const [pastSurgical, setPastSurgical] = useState([])
  const [familyHx,     setFamilyHx]     = useState([])

  const { register, handleSubmit, reset } = useForm()

  useEffect(() => {
    if (!admissionId) return
    clinicalHistoryApi(admissionId).get().then(({ data }) => {
      reset({
        chief_complaint: data.chief_complaint,
        hpi: data.hpi,
        tobacco_use: data.tobacco_use,
        alcohol_use: data.alcohol_use,
        substance_use: data.substance_use != null ? String(data.substance_use) : '',
        substance_use_type: data.substance_use_type,
        occupation: data.occupation,
        occupational_exposure: data.occupational_exposure,
      })
      if (data.past_medical_history?.length)  setPastMedical(data.past_medical_history)
      if (data.past_surgical_history?.length) setPastSurgical(data.past_surgical_history)
      if (data.family_history?.length)        setFamilyHx(data.family_history)
    }).catch(() => {})
  }, [admissionId])

  const onSave = handleSubmit(async (data) => {
    setLoading(true)
    try {
      await clinicalHistoryApi(admissionId).upsert({
        ...data,
        past_medical_history:  pastMedical,
        past_surgical_history: pastSurgical,
        family_history:        familyHx,
        substance_use:         data.substance_use === 'true',
      })
      toast.success('Clinical History saved')
      next()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Save failed')
    } finally { setLoading(false) }
  })

  return (
    <div>
      {/* Section 3a — Presenting Complaint & HPI */}
      <div className="form-section">
        <h3 className="section-title">Presenting Complaint & History of Present Illness</h3>
        <div className="space-y-4">
          <Field label="Chief Complaint (CC)">
            <Input register={register('chief_complaint')} placeholder="Primary complaint" />
          </Field>
          <Field label="History of Present Illness (HPI)">
            <Textarea register={register('hpi')} rows={5}
              placeholder="Onset · Location · Duration · Character · Aggravating/Relieving · Radiation · Timing · Severity (NIH SOAP format)" />
          </Field>
        </div>
      </div>

      {/* Section 3b — Past History */}
      <div className="form-section">
        <h3 className="section-title">Past Medical, Surgical & Family History</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <TagInput label="Past Medical History" value={pastMedical} onChange={setPastMedical} />
          <TagInput label="Past Surgical History" value={pastSurgical} onChange={setPastSurgical} />
          <TagInput label="Family History" value={familyHx} onChange={setFamilyHx} />
        </div>
      </div>

      {/* Section 3c — Social & Occupational */}
      <div className="form-section">
        <h3 className="section-title">Social & Occupational History</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Field label="Tobacco Use">
            <Select register={register('tobacco_use')} options={YNE} placeholder="Select" />
          </Field>
          <Field label="Alcohol Use">
            <Select register={register('alcohol_use')} options={YNE} placeholder="Select" />
          </Field>
          <Field label="Substance Use">
            <Select register={register('substance_use')} options={[{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }]} placeholder="Select" />
          </Field>
          <Field label="Substance Type (if Yes)">
            <Input register={register('substance_use_type')} placeholder="Type / substance name" />
          </Field>
          <Field label="Occupation">
            <Input register={register('occupation')} placeholder="e.g. Engineer" />
          </Field>
          <Field label="Occupational Exposure">
            <Input register={register('occupational_exposure')} placeholder="e.g. Chemicals, dust" />
          </Field>
        </div>
      </div>

      <StepActions loading={loading} onSave={onSave} />
    </div>
  )
}

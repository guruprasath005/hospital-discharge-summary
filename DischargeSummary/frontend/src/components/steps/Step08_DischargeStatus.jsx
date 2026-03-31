import { useForm } from 'react-hook-form'
import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { Field, Input, Select } from '../ui/Field'
import StepActions from '../ui/StepActions'
import { dischargeStatusApi } from '../../api/client'
import { useFormCtx } from '../../context/FormContext'

const CONDITION  = ['Stable', 'Improving', 'Critical']
const MOBILITY   = ['Ambulatory', 'Assisted', 'Bedbound']
const DIET       = ['Oral', 'NG', 'TPN', 'Modified']
const CONTINENCE = ['Continent', 'Incontinent']
const MMSE_INT   = ['Normal', 'Impaired']
const YNA        = ['Yes', 'No', 'NA']

export default function Step08() {
  const { next, admissionId } = useFormCtx()
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, reset } = useForm()

  useEffect(() => {
    if (!admissionId) return
    dischargeStatusApi(admissionId).get().then(({ data }) => {
      reset({
        general_condition: data.general_condition,
        mobility_status:   data.mobility_status,
        diet_nutrition:    data.diet_nutrition,
        continence:        data.continence,
        mmse_score:        data.mmse_score,
        mmse_interpretation: data.mmse_interpretation,
        activity_restrictions: data.activity_restrictions,
        dietary_restrictions:  data.dietary_restrictions,
      })
    }).catch(() => {})
  }, [admissionId])

  const onSave = handleSubmit(async (data) => {
    setLoading(true)
    try {
      await dischargeStatusApi(admissionId).upsert(data)
      toast.success('Discharge Status saved')
      next()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Save failed')
    } finally { setLoading(false) }
  })

  return (
    <div>
      <div className="form-section">
        <h3 className="section-title">Condition at Discharge</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Field label="General Condition">
            <Select register={register('general_condition')} options={CONDITION} placeholder="Select" />
          </Field>
          <Field label="Mobility Status">
            <Select register={register('mobility_status')} options={MOBILITY} placeholder="Select" />
          </Field>
          <Field label="Diet / Nutrition">
            <Select register={register('diet_nutrition')} options={DIET} placeholder="Select" />
          </Field>
          <Field label="Continence">
            <Select register={register('continence')} options={CONTINENCE} placeholder="Select" />
          </Field>
          <Field label="MMSE Score (/ 30)">
            <Input register={register('mmse_score')} type="number" min="0" max="30" placeholder="28" />
          </Field>
          <Field label="MMSE Interpretation">
            <Select register={register('mmse_interpretation')} options={MMSE_INT} placeholder="Select" />
          </Field>
        </div>
      </div>

      <div className="form-section">
        <h3 className="section-title">Functional Status Restrictions</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Activity Restrictions">
            <textarea {...register('activity_restrictions')} rows={3} placeholder="e.g. No heavy lifting for 6 weeks..." className="field-textarea" />
          </Field>
          <Field label="Dietary Restrictions">
            <textarea {...register('dietary_restrictions')} rows={3} placeholder="e.g. Low sodium, diabetic diet..." className="field-textarea" />
          </Field>
        </div>
      </div>

      <StepActions loading={loading} onSave={onSave} />
    </div>
  )
}

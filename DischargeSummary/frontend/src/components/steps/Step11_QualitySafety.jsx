import { useForm } from 'react-hook-form'
import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { Field, Input, Select } from '../ui/Field'
import StepActions from '../ui/StepActions'
import { qualitySafetyApi } from '../../api/client'
import { useFormCtx } from '../../context/FormContext'

const YNA   = ['Yes', 'No', 'NA']
const DNAR  = ['Active', 'Not Active', 'NA']

const indicators = [
  { key: 'vte_prophylaxis',    label: 'VTE Prophylaxis (DVT/PE Prevention)' },
  { key: 'fall_risk',          label: 'Fall Risk Assessment (Morse / Hendrich)' },
  { key: 'pressure_ulcer',     label: 'Pressure Ulcer Risk Assessment (Braden Scale)' },
  { key: 'sepsis_bundle',      label: 'Sepsis Bundle Compliance (Surviving Sepsis Campaign)' },
  { key: 'code_status',        label: 'Code Status / Advance Care Planning Documented' },
  { key: 'informed_consent',   label: 'Informed Consent Obtained for All Procedures' },
  { key: 'patient_id_protocol',label: 'Patient Identification Protocol (2-Point ID) Followed' },
  { key: 'pain_assessment',    label: 'Pain Assessment Documented (NRS / VAS / FLACC Scale)' },
]

function IndicatorRow({ label, prefix, register }) {
  return (
    <tr className="border-b border-gray-100">
      <td className="table-td">{label}</td>
      <td className="table-td">
        <div className="flex gap-4">
          {['true', 'false'].map((v) => (
            <label key={v} className="flex items-center gap-1.5 text-sm cursor-pointer">
              <input type="radio" value={v} {...register(`${prefix}_applicable`)} className="text-blue-600" />
              {v === 'true' ? 'Yes' : 'No'}
            </label>
          ))}
        </div>
      </td>
      <td className="table-td">
        <div className="flex gap-4">
          {['true', 'false'].map((v) => (
            <label key={v} className="flex items-center gap-1.5 text-sm cursor-pointer">
              <input type="radio" value={v} {...register(`${prefix}_complied`)} className="text-blue-600" />
              {v === 'true' ? 'Yes' : 'No'}
            </label>
          ))}
        </div>
      </td>
    </tr>
  )
}

export default function Step11() {
  const { next, admissionId } = useFormCtx()
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, reset } = useForm()

  useEffect(() => {
    if (!admissionId) return
    qualitySafetyApi(admissionId).get().then(({ data }) => {
      const b = (v) => v == null ? '' : String(v)
      const resetData = { ...data }
      indicators.forEach(({ key }) => {
        resetData[`${key}_applicable`] = b(data[`${key}_applicable`])
        resetData[`${key}_complied`]   = b(data[`${key}_complied`])
      })
      resetData.advance_directive_on_file = b(data.advance_directive_on_file)
      reset(resetData)
    }).catch(() => {})
  }, [admissionId])

  const onSave = handleSubmit(async (data) => {
    setLoading(true)
    try {
      const bools = [...indicators.map((i) => i.key), 'readmission_risk', 'adverse_event']
      const payload = { ...data }
      bools.forEach((k) => {
        if (payload[`${k}_applicable`]) payload[`${k}_applicable`] = payload[`${k}_applicable`] === 'true'
        if (payload[`${k}_complied`])   payload[`${k}_complied`]   = payload[`${k}_complied`]   === 'true'
      })
      payload.advance_directive_on_file = payload.advance_directive_on_file === 'true'
      await qualitySafetyApi(admissionId).upsert(payload)
      toast.success('Quality & Safety saved')
      next()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Save failed')
    } finally { setLoading(false) }
  })

  return (
    <div>
      <div className="form-section">
        <h3 className="section-title">Quality Indicators & Patient Safety — Joint Commission / NIH</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="table-th">Parameter</th>
                <th className="table-th w-36">Applicable</th>
                <th className="table-th w-36">Complied</th>
              </tr>
            </thead>
            <tbody>
              {indicators.map((ind) => (
                <IndicatorRow key={ind.key} label={ind.label} prefix={ind.key} register={register} />
              ))}
              {/* Pain score */}
              <tr className="border-b border-gray-100 bg-blue-50">
                <td className="table-td" colSpan={3}>
                  <div className="grid grid-cols-3 gap-4">
                    <Field label="Pain Scale Used"><Input register={register('pain_scale_used')} placeholder="NRS / VAS / FLACC" /></Field>
                    <Field label="Pain Score"><Input register={register('pain_score')} type="number" min="0" max="10" placeholder="0–10" /></Field>
                    <Field label="Readmission Risk Score (LACE)"><Input register={register('readmission_risk_score')} type="number" placeholder="Score" /></Field>
                  </div>
                </td>
              </tr>
              {/* Adverse event */}
              <tr className="border-b border-gray-100">
                <td className="table-td">Adverse Event / Near Miss Reported (Incident Report Filed)</td>
                <td className="table-td">—</td>
                <td className="table-td">
                  <Select register={register('adverse_event_reported')} options={YNA} placeholder="Select" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Advance Directives */}
      <div className="form-section">
        <h3 className="section-title">Advance Directives / DNAR Status</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="field-label">Advance Directive on File</label>
            <div className="flex gap-4 mt-1">
              {['true', 'false'].map((v) => (
                <label key={v} className="flex items-center gap-1.5 text-sm cursor-pointer">
                  <input type="radio" value={v} {...register('advance_directive_on_file')} className="text-blue-600" />
                  {v === 'true' ? 'Yes' : 'No'}
                </label>
              ))}
            </div>
          </div>
          <Field label="DNAR Order">
            <Select register={register('dnar_status')} options={DNAR} placeholder="Select" />
          </Field>
          <Field label="Surrogate Decision Maker">
            <Input register={register('surrogate_decision_maker')} placeholder="Name of surrogate" />
          </Field>
        </div>
      </div>

      <StepActions loading={loading} onSave={onSave} />
    </div>
  )
}

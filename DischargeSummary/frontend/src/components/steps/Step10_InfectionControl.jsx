import { useForm } from 'react-hook-form'
import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { Field, Select } from '../ui/Field'
import StepActions from '../ui/StepActions'
import { infectionControlApi } from '../../api/client'
import { useFormCtx } from '../../context/FormContext'

const ISOLATION = ['Contact', 'Droplet', 'Airborne', 'None']
const MDRO      = ['Positive', 'Negative', 'Pending', 'Not Done']
const YNA       = ['Yes', 'No', 'NA']

function DeviceRow({ label, prefix, register }) {
  return (
    <div className="p-4 bg-gray-50 rounded-lg">
      <p className="text-sm font-medium text-gray-700 mb-3">{label}</p>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="field-label">Present</label>
          <div className="flex gap-4 mt-1">
            {['true', 'false'].map((v) => (
              <label key={v} className="flex items-center gap-1.5 text-sm cursor-pointer">
                <input type="radio" value={v} {...register(`${prefix}_present`)} className="text-blue-600" />
                {v === 'true' ? 'Yes' : 'No'}
              </label>
            ))}
          </div>
        </div>
        <div>
          <label className="field-label">Start Date</label>
          <input type="date" {...register(`${prefix}_start_date`)} className="field-input" />
        </div>
        <div>
          <label className="field-label">End Date</label>
          <input type="date" {...register(`${prefix}_end_date`)} className="field-input" />
        </div>
      </div>
    </div>
  )
}

export default function Step10() {
  const { next, admissionId } = useFormCtx()
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, reset } = useForm()

  useEffect(() => {
    if (!admissionId) return
    const fmtDate = (v) => v ? new Date(v).toISOString().slice(0, 10) : ''
    infectionControlApi(admissionId).get().then(({ data }) => {
      reset({
        cauti_present:   String(!!data.cauti_present),
        clabsi_present:  String(!!data.clabsi_present),
        vap_present:     String(!!data.vap_present),
        ssi_noted:       String(!!data.ssi_noted),
        cauti_start_date:  fmtDate(data.cauti_start_date),
        cauti_end_date:    fmtDate(data.cauti_end_date),
        clabsi_start_date: fmtDate(data.clabsi_start_date),
        clabsi_end_date:   fmtDate(data.clabsi_end_date),
        vap_start_date:    fmtDate(data.vap_start_date),
        vap_end_date:      fmtDate(data.vap_end_date),
        ssi_start_date:    fmtDate(data.ssi_start_date),
        ssi_end_date:      fmtDate(data.ssi_end_date),
        isolation_required:   String(!!data.isolation_required),
        isolation_type:       data.isolation_type,
        isolation_start_date: fmtDate(data.isolation_start_date),
        isolation_end_date:   fmtDate(data.isolation_end_date),
        mdro_screening:       data.mdro_screening,
        mdro_screening_date:  fmtDate(data.mdro_screening_date),
        notifiable_disease_reported: data.notifiable_disease_reported,
        notifiable_disease_date:     fmtDate(data.notifiable_disease_date),
      })
    }).catch(() => {})
  }, [admissionId])

  const onSave = handleSubmit(async (data) => {
    setLoading(true)
    try {
      const payload = {
        ...data,
        cauti_present:  data.cauti_present  === 'true',
        clabsi_present: data.clabsi_present === 'true',
        vap_present:    data.vap_present    === 'true',
        ssi_noted:      data.ssi_noted      === 'true',
        isolation_required: data.isolation_required === 'true',
      }
      await infectionControlApi(admissionId).upsert(payload)
      toast.success('Infection Control saved')
      next()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Save failed')
    } finally { setLoading(false) }
  })

  return (
    <div>
      <div className="form-section">
        <h3 className="section-title">Infection Prevention & Control — CDC HAI / NHSN Guidelines</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <DeviceRow label="CAUTI — Urinary Catheter" prefix="cauti" register={register} />
          <DeviceRow label="CLABSI — Central Line" prefix="clabsi" register={register} />
          <DeviceRow label="VAP — Mechanical Ventilation" prefix="vap" register={register} />
          <DeviceRow label="SSI — Surgical Site Infection" prefix="ssi" register={register} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-100">
          <div>
            <label className="field-label">Isolation Required</label>
            <div className="flex gap-4 mt-1">
              {['true', 'false'].map((v) => (
                <label key={v} className="flex items-center gap-1.5 text-sm cursor-pointer">
                  <input type="radio" value={v} {...register('isolation_required')} className="text-blue-600" />
                  {v === 'true' ? 'Yes' : 'No'}
                </label>
              ))}
            </div>
          </div>
          <Field label="Isolation Type">
            <Select register={register('isolation_type')} options={ISOLATION} placeholder="Select" />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <div><label className="field-label">Start</label><input type="date" {...register('isolation_start_date')} className="field-input" /></div>
            <div><label className="field-label">End</label><input type="date" {...register('isolation_end_date')} className="field-input" /></div>
          </div>

          <Field label="MDRO Screening (MRSA/VRE/ESBL)">
            <Select register={register('mdro_screening')} options={MDRO} placeholder="Select" />
          </Field>
          <div><label className="field-label">MDRO Screening Date</label><input type="date" {...register('mdro_screening_date')} className="field-input mt-1" /></div>

          <Field label="Notifiable Disease Reported">
            <Select register={register('notifiable_disease_reported')} options={YNA} placeholder="Select" />
          </Field>
          <div><label className="field-label">Notification Date</label><input type="date" {...register('notifiable_disease_date')} className="field-input mt-1" /></div>
        </div>
      </div>

      <StepActions loading={loading} onSave={onSave} />
    </div>
  )
}

import { useForm } from 'react-hook-form'
import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { PlusCircle, Trash2 } from 'lucide-react'
import { Field, Input, Textarea, CheckRow } from '../ui/Field'
import StepActions from '../ui/StepActions'
import { dischargeStatusApi } from '../../api/client'
import { useFormCtx } from '../../context/FormContext'

const emptyAppt     = () => ({ department: '', physician: '', datetime: '', purpose: '' })
const emptyReferral = () => ({ service: '', contact: '', reason: '' })

export default function Step09() {
  const { next, admissionId } = useFormCtx()
  const [loading,   setLoading]   = useState(false)
  const [appts,     setAppts]     = useState([emptyAppt()])
  const [referrals, setReferrals] = useState([emptyReferral()])

  const { register, handleSubmit, reset } = useForm()

  useEffect(() => {
    if (!admissionId) return
    dischargeStatusApi(admissionId).get().then(({ data }) => {
      reset({
        education_diagnosis_explained:    data.education_diagnosis_explained,
        education_written_instructions:   data.education_written_instructions,
        education_language:               data.education_language,
        education_medication_counselling: data.education_medication_counselling,
        education_warning_signs:          data.education_warning_signs,
        education_dietary_lifestyle:      data.education_dietary_lifestyle,
        education_wound_care:             data.education_wound_care,
        pending_tests:                    data.pending_tests,
      })
      if (data.followup_appointments?.length) setAppts(data.followup_appointments)
      if (data.referrals?.length)             setReferrals(data.referrals)
    }).catch(() => {})
  }, [admissionId])

  const updAppt = (i, k, v) => setAppts((r)     => r.map((row, idx) => idx === i ? { ...row, [k]: v } : row))
  const updRef  = (i, k, v) => setReferrals((r) => r.map((row, idx) => idx === i ? { ...row, [k]: v } : row))

  const onSave = handleSubmit(async (data) => {
    setLoading(true)
    try {
      await dischargeStatusApi(admissionId).upsert({
        education_diagnosis_explained:    data.education_diagnosis_explained    || false,
        education_written_instructions:   data.education_written_instructions   || false,
        education_language:               data.education_language,
        education_medication_counselling: data.education_medication_counselling || false,
        education_warning_signs:          data.education_warning_signs          || false,
        education_dietary_lifestyle:      data.education_dietary_lifestyle      || false,
        education_wound_care:             data.education_wound_care || 'NA',
        followup_appointments: appts.filter((a) => a.department),
        referrals:             referrals.filter((r) => r.service),
        pending_tests:         data.pending_tests,
      })
      toast.success('Discharge Instructions saved')
      next()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Save failed')
    } finally { setLoading(false) }
  })

  return (
    <div>
      {/* Patient Education Checklist */}
      <div className="form-section">
        <h3 className="section-title">Patient & Caregiver Education Checklist</h3>
        <p className="text-xs text-gray-400 mb-4">Per NHS & NIH Standards</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <CheckRow label="Diagnosis explanation and prognosis communicated to patient/guardian" register={register('education_diagnosis_explained')} />
          <CheckRow label="Medication counselling completed (dose, timing, side effects, adherence)" register={register('education_medication_counselling')} />
          <CheckRow label="Warning signs / red flags explained (when to seek emergency care)" register={register('education_warning_signs')} />
          <CheckRow label="Dietary and lifestyle modifications discussed" register={register('education_dietary_lifestyle')} />
          <div className="flex items-center gap-4">
            <CheckRow label="Written discharge instructions provided" register={register('education_written_instructions')} />
            <Field label="Language">
              <Input register={register('education_language')} placeholder="Tamil / English" />
            </Field>
          </div>
          <div>
            <label className="field-label">Wound care / dressing instructions</label>
            <div className="flex gap-4 mt-1">
              {['Yes', 'No', 'NA'].map((v) => (
                <label key={v} className="flex items-center gap-1.5 text-sm cursor-pointer">
                  <input type="radio" value={v} {...register('education_wound_care')} className="text-blue-600" /> {v}
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Follow-Up Appointments */}
      <div className="form-section">
        <h3 className="section-title">Follow-Up Appointments</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr>
              <th className="table-th">Department / Clinic</th>
              <th className="table-th">Physician</th>
              <th className="table-th w-40">Date & Time</th>
              <th className="table-th">Purpose / Tests Pending</th>
              <th className="table-th w-10"></th>
            </tr></thead>
            <tbody className="divide-y divide-gray-100">
              {appts.map((row, i) => (
                <tr key={i}>
                  <td className="table-td"><input value={row.department} onChange={(e) => updAppt(i, 'department', e.target.value)} placeholder="e.g. Cardiology OPD" className="field-input" /></td>
                  <td className="table-td"><input value={row.physician} onChange={(e) => updAppt(i, 'physician', e.target.value)} placeholder="Dr. Name" className="field-input" /></td>
                  <td className="table-td"><input type="datetime-local" value={row.datetime} onChange={(e) => updAppt(i, 'datetime', e.target.value)} className="field-input" /></td>
                  <td className="table-td"><input value={row.purpose} onChange={(e) => updAppt(i, 'purpose', e.target.value)} placeholder="Review + ECG" className="field-input" /></td>
                  <td className="table-td">{appts.length > 1 && <button type="button" onClick={() => setAppts(appts.filter((_, idx) => idx !== i))} className="btn-danger"><Trash2 size={14} /></button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" onClick={() => setAppts([...appts, emptyAppt()])} className="btn-ghost mt-2 flex items-center gap-1"><PlusCircle size={14} /> Add Appointment</button>
      </div>

      {/* Referrals */}
      <div className="form-section">
        <h3 className="section-title">Referrals & Community Services</h3>
        <div className="space-y-2">
          {referrals.map((row, i) => (
            <div key={i} className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 bg-gray-50 rounded-lg">
              <input value={row.service} onChange={(e) => updRef(i, 'service', e.target.value)} placeholder="Service / Agency" className="field-input" />
              <input value={row.contact} onChange={(e) => updRef(i, 'contact', e.target.value)} placeholder="Contact / Number" className="field-input" />
              <div className="flex gap-2">
                <input value={row.reason} onChange={(e) => updRef(i, 'reason', e.target.value)} placeholder="Reason for referral" className="field-input flex-1" />
                {referrals.length > 1 && <button type="button" onClick={() => setReferrals(referrals.filter((_, idx) => idx !== i))} className="btn-danger"><Trash2 size={14} /></button>}
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setReferrals([...referrals, emptyReferral()])} className="btn-ghost mt-2 flex items-center gap-1"><PlusCircle size={14} /> Add Referral</button>
      </div>

      {/* Pending Tests */}
      <div className="form-section">
        <h3 className="section-title">Tests / Reports Pending at Discharge</h3>
        <Textarea register={register('pending_tests')} rows={3} placeholder="e.g. Final culture sensitivity report awaited, MRI brain report pending..." />
      </div>

      <StepActions loading={loading} onSave={onSave} />
    </div>
  )
}

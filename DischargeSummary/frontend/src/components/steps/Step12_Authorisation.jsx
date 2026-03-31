import { useForm } from 'react-hook-form'
import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { Field, Input } from '../ui/Field'
import StepActions from '../ui/StepActions'
import { authorisationApi } from '../../api/client'
import { useFormCtx } from '../../context/FormContext'

function SignBlock({ title, fields, register }) {
  return (
    <div className="p-4 border border-gray-200 rounded-lg bg-gray-50">
      <p className="text-sm font-semibold text-gray-700 mb-3">{title}</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {fields.map(({ label, name, type = 'text', placeholder }) => (
          <Field key={name} label={label}>
            <Input register={register(name)} type={type} placeholder={placeholder} />
          </Field>
        ))}
      </div>
    </div>
  )
}

export default function Step12() {
  const { next, admissionId } = useFormCtx()
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, reset } = useForm()

  useEffect(() => {
    if (!admissionId) return
    const fmtDT = (v) => v ? new Date(v).toISOString().slice(0, 16) : ''
    authorisationApi(admissionId).get().then(({ data }) => {
      reset({
        physician_name:       data.physician_name,
        physician_reg_no:     data.physician_reg_no,
        physician_department: data.physician_department,
        physician_signed_at:  fmtDT(data.physician_signed_at),
        patient_name:         data.patient_name,
        patient_relationship: data.patient_relationship,
        patient_signed_at:    fmtDT(data.patient_signed_at),
        resident_name:        data.resident_name,
        resident_signed_at:   fmtDT(data.resident_signed_at),
        nurse_name:           data.nurse_name,
        nurse_signed_at:      fmtDT(data.nurse_signed_at),
      })
    }).catch(() => {})
  }, [admissionId])

  const onSave = handleSubmit(async (data) => {
    setLoading(true)
    try {
      await authorisationApi(admissionId).upsert(data)
      toast.success('Authorisation saved')
      next()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Save failed')
    } finally { setLoading(false) }
  })

  return (
    <div>
      <div className="form-section">
        <h3 className="section-title">Authorisation & Signatures</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SignBlock
            title="Discharging Physician"
            register={register}
            fields={[
              { label: 'Name', name: 'physician_name', placeholder: 'Dr. Full Name' },
              { label: 'Registration No.', name: 'physician_reg_no', placeholder: 'MCI / State Reg. No.' },
              { label: 'Department', name: 'physician_department', placeholder: 'Department' },
              { label: 'Date & Time Signed', name: 'physician_signed_at', type: 'datetime-local' },
            ]}
          />
          <SignBlock
            title="Patient / Legal Guardian Acknowledgement"
            register={register}
            fields={[
              { label: 'Name', name: 'patient_name', placeholder: 'Patient / Guardian name' },
              { label: 'Relationship to Patient', name: 'patient_relationship', placeholder: 'Self / Wife / Son...' },
              { label: 'Date & Time Signed', name: 'patient_signed_at', type: 'datetime-local' },
            ]}
          />
          <SignBlock
            title="Senior Resident / Registrar"
            register={register}
            fields={[
              { label: 'Name', name: 'resident_name', placeholder: 'Dr. Full Name' },
              { label: 'Date Signed', name: 'resident_signed_at', type: 'datetime-local' },
            ]}
          />
          <SignBlock
            title="Nursing In-Charge"
            register={register}
            fields={[
              { label: 'Name', name: 'nurse_name', placeholder: 'Nurse Full Name' },
              { label: 'Date Signed', name: 'nurse_signed_at', type: 'datetime-local' },
            ]}
          />
        </div>
        <p className="text-xs text-gray-400 mt-4">
          Note: Wet signatures / digital signatures will be captured at the final PDF stage.
        </p>
      </div>

      <StepActions loading={loading} onSave={onSave} />
    </div>
  )
}

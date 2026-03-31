import { useForm } from 'react-hook-form'
import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { Field, Input, Select, Textarea } from '../ui/Field'
import StepActions from '../ui/StepActions'
import { createPatient, updatePatient, createAdmission, updateAdmission, getAdmission } from '../../api/client'
import { useFormCtx } from '../../context/FormContext'

const GENDER   = ['Male', 'Female', 'Other']
const MODE     = ['Emergency', 'Elective', 'Transfer', 'OPD Referral']
const DTYPE    = ['Routine', 'LAMA', 'Transfer', 'Expired']

export default function Step01() {
  const { next, patientId, setPatientId, admissionId, setAdmissionId } = useFormCtx()
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  useEffect(() => {
    if (!admissionId) return
    const fmtDate = (v) => v ? new Date(v).toISOString().slice(0, 10) : ''
    const fmtDT   = (v) => v ? new Date(v).toISOString().slice(0, 16) : ''
    getAdmission(admissionId).then(({ data }) => {
      const p = data.patient || {}
      if (!patientId && data.patient_id) setPatientId(data.patient_id)
      reset({
        name: p.name, date_of_birth: fmtDate(p.date_of_birth), gender: p.gender,
        mrn: p.mrn, national_id: p.national_id, insurance_payer_id: p.insurance_payer_id,
        address: p.address,
        emergency_contact_name: p.emergency_contact_name,
        emergency_contact_relation: p.emergency_contact_relation,
        emergency_contact_phone: p.emergency_contact_phone,
        admission_datetime: fmtDT(data.admission_datetime),
        discharge_datetime: fmtDT(data.discharge_datetime),
        length_of_stay_days: data.length_of_stay_days,
        ward: data.ward, unit: data.unit, bed_no: data.bed_no,
        admitting_physician: data.admitting_physician,
        discharging_physician: data.discharging_physician,
        mode_of_admission: data.mode_of_admission,
        discharge_type: data.discharge_type,
        reason_for_admission: data.reason_for_admission,
      })
    }).catch(() => {})
  }, [admissionId])

  const onSave = handleSubmit(async (data) => {
    setLoading(true)
    try {
      const patientPayload = {
        name: data.name, date_of_birth: data.date_of_birth, gender: data.gender,
        mrn: data.mrn, national_id: data.national_id,
        insurance_payer_id: data.insurance_payer_id, address: data.address,
        emergency_contact_name: data.emergency_contact_name,
        emergency_contact_relation: data.emergency_contact_relation,
        emergency_contact_phone: data.emergency_contact_phone,
      }
      let pid = patientId
      if (!pid) {
        const res = await createPatient(patientPayload)
        pid = res.data.id
        setPatientId(pid)
      } else {
        await updatePatient(pid, patientPayload)
      }

      const admPayload = {
        patient_id: pid,
        admission_datetime: data.admission_datetime,
        discharge_datetime: data.discharge_datetime || null,
        length_of_stay_days: data.length_of_stay_days ? Number(data.length_of_stay_days) : null,
        ward: data.ward, unit: data.unit, bed_no: data.bed_no,
        admitting_physician: data.admitting_physician,
        discharging_physician: data.discharging_physician,
        mode_of_admission: data.mode_of_admission,
        discharge_type: data.discharge_type || null,
        reason_for_admission: data.reason_for_admission,
      }
      let aid = admissionId
      if (!aid) {
        const res = await createAdmission(admPayload)
        aid = res.data.id
        setAdmissionId(aid)
      } else {
        await updateAdmission(aid, admPayload)
      }

      toast.success('Patient & Admission saved')
      next()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Save failed')
    } finally {
      setLoading(false)
    }
  })

  return (
    <div>
      {/* Patient Details */}
      <div className="form-section">
        <h3 className="section-title">Patient Identification</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="Full Name" error={errors.name?.message} required>
            <Input register={register('name', { required: 'Required' })} error={errors.name} placeholder="Patient full name" />
          </Field>
          <Field label="Date of Birth" error={errors.date_of_birth?.message} required>
            <Input register={register('date_of_birth', { required: 'Required' })} error={errors.date_of_birth} type="date" />
          </Field>
          <Field label="Gender" error={errors.gender?.message} required>
            <Select register={register('gender', { required: 'Required' })} error={errors.gender} options={GENDER} placeholder="Select gender" />
          </Field>
          <Field label="MRN / Hospital ID" error={errors.mrn?.message} required>
            <Input register={register('mrn', { required: 'Required' })} error={errors.mrn} placeholder="MRN-2025-001" />
          </Field>
          <Field label="National ID / Aadhaar">
            <Input register={register('national_id')} placeholder="XXXX-XXXX-XXXX" />
          </Field>
          <Field label="Insurance / Payer ID">
            <Input register={register('insurance_payer_id')} placeholder="Insurance ID" />
          </Field>
          <div className="md:col-span-3">
            <Field label="Address">
              <Input register={register('address')} placeholder="Full address" />
            </Field>
          </div>
        </div>
      </div>

      {/* Emergency Contact */}
      <div className="form-section">
        <h3 className="section-title">Emergency Contact</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="Contact Name">
            <Input register={register('emergency_contact_name')} placeholder="Name" />
          </Field>
          <Field label="Relationship">
            <Input register={register('emergency_contact_relation')} placeholder="e.g. Wife, Son" />
          </Field>
          <Field label="Phone">
            <Input register={register('emergency_contact_phone')} placeholder="+91 XXXXX XXXXX" />
          </Field>
        </div>
      </div>

      {/* Admission Details */}
      <div className="form-section">
        <h3 className="section-title">Admission Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="Admission Date & Time" error={errors.admission_datetime?.message} required>
            <Input register={register('admission_datetime', { required: 'Required' })} error={errors.admission_datetime} type="datetime-local" />
          </Field>
          <Field label="Discharge Date & Time">
            <Input register={register('discharge_datetime')} type="datetime-local" />
          </Field>
          <Field label="Length of Stay (days)">
            <Input register={register('length_of_stay_days')} type="number" min="0" placeholder="7" />
          </Field>
          <Field label="Ward">
            <Input register={register('ward')} placeholder="e.g. Cardiology" />
          </Field>
          <Field label="Unit">
            <Input register={register('unit')} placeholder="e.g. ICU, HDU" />
          </Field>
          <Field label="Bed No.">
            <Input register={register('bed_no')} placeholder="B-12" />
          </Field>
          <Field label="Admitting Physician">
            <Input register={register('admitting_physician')} placeholder="Dr. Name" />
          </Field>
          <Field label="Discharging Physician">
            <Input register={register('discharging_physician')} placeholder="Dr. Name" />
          </Field>
          <Field label="Mode of Admission" error={errors.mode_of_admission?.message} required>
            <Select register={register('mode_of_admission', { required: 'Required' })} error={errors.mode_of_admission} options={MODE} placeholder="Select mode" />
          </Field>
          <Field label="Discharge Type">
            <Select register={register('discharge_type')} options={DTYPE} placeholder="Select type" />
          </Field>
          <div className="md:col-span-2">
            <Field label="Reason for Admission">
              <Textarea register={register('reason_for_admission')} placeholder="Chief reason for admission..." rows={2} />
            </Field>
          </div>
        </div>
      </div>

      <StepActions loading={loading} onSave={onSave} />
    </div>
  )
}

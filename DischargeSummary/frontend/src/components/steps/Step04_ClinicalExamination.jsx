import { useForm } from 'react-hook-form'
import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { Field, Input, Select, Textarea } from '../ui/Field'
import StepActions from '../ui/StepActions'
import { vitalsApi } from '../../api/client'
import { useFormCtx } from '../../context/FormContext'

const WOUND = ['Healed', 'Healing', 'Open', 'Drain in situ']

function VitalsBlock({ title, prefix, register }) {
  return (
    <div className="form-section">
      <h3 className="section-title">{title}</h3>
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <Field label="Temp (°C)"><Input register={register(`${prefix}_temp`)} type="number" step="0.1" placeholder="37.0" /></Field>
        <Field label="HR (bpm)"><Input register={register(`${prefix}_hr`)} type="number" placeholder="80" /></Field>
        <Field label="BP Systolic"><Input register={register(`${prefix}_bp_sys`)} type="number" placeholder="120" /></Field>
        <Field label="BP Diastolic"><Input register={register(`${prefix}_bp_dia`)} type="number" placeholder="80" /></Field>
        <Field label="RR (/min)"><Input register={register(`${prefix}_rr`)} type="number" placeholder="16" /></Field>
        <Field label="SpO₂ (%)"><Input register={register(`${prefix}_spo2`)} type="number" step="0.1" placeholder="98" /></Field>
        <Field label="GCS Eye (1-4)"><Input register={register(`${prefix}_gcs_e`)} type="number" min="1" max="4" placeholder="4" /></Field>
        <Field label="GCS Verbal (1-5)"><Input register={register(`${prefix}_gcs_v`)} type="number" min="1" max="5" placeholder="5" /></Field>
        <Field label="GCS Motor (1-6)"><Input register={register(`${prefix}_gcs_m`)} type="number" min="1" max="6" placeholder="6" /></Field>
        {prefix === 'adm' && <>
          <Field label="Height (cm)"><Input register={register('height_cm')} type="number" placeholder="170" /></Field>
          <Field label="Weight (kg)"><Input register={register('weight_kg')} type="number" step="0.1" placeholder="70" /></Field>
          <Field label="BMI"><Input register={register('bmi')} type="number" step="0.1" placeholder="24.2" /></Field>
          <Field label="BSA (m²)"><Input register={register('bsa')} type="number" step="0.01" placeholder="1.85" /></Field>
        </>}
        {prefix === 'dis' && (
          <Field label="Wound / Drain Status">
            <Select register={register('wound_drain_status')} options={WOUND} placeholder="Select" />
          </Field>
        )}
      </div>
    </div>
  )
}

export default function Step04() {
  const { next, admissionId } = useFormCtx()
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, reset } = useForm()

  useEffect(() => {
    if (!admissionId) return
    vitalsApi(admissionId).getAll().then(({ data }) => {
      if (!data.length) return
      const adm = data.find((v) => v.recorded_at === 'Admission') || {}
      const dis = data.find((v) => v.recorded_at === 'Discharge') || {}
      reset({
        adm_temp: adm.temperature_c,   adm_hr: adm.heart_rate_bpm,
        adm_bp_sys: adm.bp_systolic,   adm_bp_dia: adm.bp_diastolic,
        adm_rr: adm.respiratory_rate,  adm_spo2: adm.spo2_percent,
        adm_gcs_e: adm.gcs_eye,        adm_gcs_v: adm.gcs_verbal, adm_gcs_m: adm.gcs_motor,
        height_cm: adm.height_cm,      weight_kg: adm.weight_kg,
        bmi: adm.bmi,                  bsa: adm.bsa,
        cardiovascular_exam: adm.cardiovascular_exam,
        respiratory_exam: adm.respiratory_exam,
        gastrointestinal_exam: adm.gastrointestinal_exam,
        neurological_exam: adm.neurological_exam,
        musculoskeletal_exam: adm.musculoskeletal_exam,
        genitourinary_exam: adm.genitourinary_exam,
        skin_lymph_exam: adm.skin_lymph_exam,
        dis_temp: dis.temperature_c,   dis_hr: dis.heart_rate_bpm,
        dis_bp_sys: dis.bp_systolic,   dis_bp_dia: dis.bp_diastolic,
        dis_rr: dis.respiratory_rate,  dis_spo2: dis.spo2_percent,
        dis_gcs_e: dis.gcs_eye,        dis_gcs_v: dis.gcs_verbal, dis_gcs_m: dis.gcs_motor,
        wound_drain_status: dis.wound_drain_status,
      })
    }).catch(() => {})
  }, [admissionId])

  const onSave = handleSubmit(async (data) => {
    setLoading(true)
    try {
      const admission = {
        recorded_at: 'Admission',
        temperature_c: data.adm_temp || null,
        heart_rate_bpm: data.adm_hr || null,
        bp_systolic: data.adm_bp_sys || null,
        bp_diastolic: data.adm_bp_dia || null,
        respiratory_rate: data.adm_rr || null,
        spo2_percent: data.adm_spo2 || null,
        gcs_eye: data.adm_gcs_e || null,
        gcs_verbal: data.adm_gcs_v || null,
        gcs_motor: data.adm_gcs_m || null,
        height_cm: data.height_cm || null,
        weight_kg: data.weight_kg || null,
        bmi: data.bmi || null,
        bsa: data.bsa || null,
        cardiovascular_exam: data.cardiovascular_exam,
        respiratory_exam: data.respiratory_exam,
        gastrointestinal_exam: data.gastrointestinal_exam,
        neurological_exam: data.neurological_exam,
        musculoskeletal_exam: data.musculoskeletal_exam,
        genitourinary_exam: data.genitourinary_exam,
        skin_lymph_exam: data.skin_lymph_exam,
      }
      const discharge = {
        recorded_at: 'Discharge',
        temperature_c: data.dis_temp || null,
        heart_rate_bpm: data.dis_hr || null,
        bp_systolic: data.dis_bp_sys || null,
        bp_diastolic: data.dis_bp_dia || null,
        respiratory_rate: data.dis_rr || null,
        spo2_percent: data.dis_spo2 || null,
        gcs_eye: data.dis_gcs_e || null,
        gcs_verbal: data.dis_gcs_v || null,
        gcs_motor: data.dis_gcs_m || null,
        wound_drain_status: data.wound_drain_status || null,
      }
      await vitalsApi(admissionId).bulkReplace([admission, discharge])
      toast.success('Clinical Examination saved')
      next()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Save failed')
    } finally { setLoading(false) }
  })

  return (
    <div>
      <VitalsBlock title="Vital Signs on Admission" prefix="adm" register={register} />

      {/* Systemic Examination */}
      <div className="form-section">
        <h3 className="section-title">Systemic Examination (Admission)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {['cardiovascular','respiratory','gastrointestinal','neurological','musculoskeletal','genitourinary'].map((sys) => (
            <Field key={sys} label={sys.charAt(0).toUpperCase() + sys.slice(1)}>
              <Input register={register(`${sys}_exam`)} placeholder="Examination findings..." />
            </Field>
          ))}
          <Field label="Skin / Lymph Nodes">
            <Input register={register('skin_lymph_exam')} placeholder="Findings..." />
          </Field>
        </div>
      </div>

      <VitalsBlock title="Vital Signs at Discharge" prefix="dis" register={register} />

      <StepActions loading={loading} onSave={onSave} />
    </div>
  )
}

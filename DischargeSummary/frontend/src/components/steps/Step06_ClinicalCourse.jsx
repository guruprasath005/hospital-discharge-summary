import { useForm } from 'react-hook-form'
import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { PlusCircle, Trash2 } from 'lucide-react'
import { Field, Input, Select, Textarea } from '../ui/Field'
import StepActions from '../ui/StepActions'
import { clinicalCourseApi } from '../../api/client'
import { useFormCtx } from '../../context/FormContext'

const ANAESTHESIA = ['GA', 'SA', 'LA', 'RA']
const BLOOD_PROD  = ['PRBC', 'FFP', 'Platelets', 'Cryo']

const emptyConsult = () => ({ specialty: '', consultant_name: '', date: '', recommendation: '' })
const emptySurgery = () => ({ procedure_name: '', date: '', surgeon: '', anaesthesia_type: 'GA' })
const emptyTransfusion = () => ({ product_type: 'PRBC', volume_ml: '', date: '', units: '', pre_hb: '', post_hb: '' })

export default function Step06() {
  const { next, admissionId } = useFormCtx()
  const [loading, setLoading] = useState(false)
  const [consults,     setConsults]     = useState([emptyConsult()])
  const [surgeries,    setSurgeries]    = useState([emptySurgery()])
  const [transfusions, setTransfusions] = useState([emptyTransfusion()])

  const { register, handleSubmit, reset } = useForm()

  useEffect(() => {
    if (!admissionId) return
    clinicalCourseApi(admissionId).get().then(({ data }) => {
      reset({ hospital_course_summary: data.hospital_course_summary })
      if (data.specialist_consultations?.length) setConsults(data.specialist_consultations)
      if (data.surgeries?.length)                setSurgeries(data.surgeries)
      if (data.blood_transfusions?.length)       setTransfusions(data.blood_transfusions)
    }).catch(() => {})
  }, [admissionId])

  const upd = (setter) => (i, key, val) => setter((r) => r.map((row, idx) => idx === i ? { ...row, [key]: val } : row))

  const onSave = handleSubmit(async (data) => {
    setLoading(true)
    try {
      await clinicalCourseApi(admissionId).upsert({
        hospital_course_summary: data.hospital_course_summary,
        specialist_consultations: consults.filter((c) => c.specialty),
        surgeries:                surgeries.filter((s) => s.procedure_name),
        blood_transfusions:       transfusions.filter((t) => t.product_type && t.date),
      })
      toast.success('Clinical Course saved')
      next()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Save failed')
    } finally { setLoading(false) }
  })

  return (
    <div>
      {/* Hospital Course */}
      <div className="form-section">
        <h3 className="section-title">Summary of Hospital Course</h3>
        <p className="text-xs text-gray-400 mb-3">Chronological course — response to treatment, complications, ICU/HDU stay. This field can also be auto-generated via Ollama.</p>
        <Textarea register={register('hospital_course_summary')} rows={8}
          placeholder="Describe the chronological course of illness, response to treatment, consultations, procedures performed..." />
      </div>

      {/* Specialist Consultations */}
      <div className="form-section">
        <h3 className="section-title">Specialist Consultations</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr>
              <th className="table-th">Specialty</th>
              <th className="table-th">Consultant</th>
              <th className="table-th w-32">Date</th>
              <th className="table-th">Key Recommendation</th>
              <th className="table-th w-10"></th>
            </tr></thead>
            <tbody className="divide-y divide-gray-100">
              {consults.map((row, i) => (
                <tr key={i}>
                  <td className="table-td"><input value={row.specialty} onChange={(e) => upd(setConsults)(i, 'specialty', e.target.value)} placeholder="e.g. Cardiology" className="field-input" /></td>
                  <td className="table-td"><input value={row.consultant_name} onChange={(e) => upd(setConsults)(i, 'consultant_name', e.target.value)} placeholder="Dr. Name" className="field-input" /></td>
                  <td className="table-td"><input type="date" value={row.date} onChange={(e) => upd(setConsults)(i, 'date', e.target.value)} className="field-input" /></td>
                  <td className="table-td"><input value={row.recommendation} onChange={(e) => upd(setConsults)(i, 'recommendation', e.target.value)} placeholder="Recommendation..." className="field-input" /></td>
                  <td className="table-td">{consults.length > 1 && <button type="button" onClick={() => setConsults(consults.filter((_, idx) => idx !== i))} className="btn-danger"><Trash2 size={14} /></button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" onClick={() => setConsults([...consults, emptyConsult()])} className="btn-ghost mt-2 flex items-center gap-1"><PlusCircle size={14} /> Add Consultation</button>
      </div>

      {/* Surgeries */}
      <div className="form-section">
        <h3 className="section-title">Surgeries / Procedures Performed</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr>
              <th className="table-th">Procedure Name</th>
              <th className="table-th w-32">Date</th>
              <th className="table-th">Operating Surgeon</th>
              <th className="table-th w-28">Anaesthesia</th>
              <th className="table-th w-10"></th>
            </tr></thead>
            <tbody className="divide-y divide-gray-100">
              {surgeries.map((row, i) => (
                <tr key={i}>
                  <td className="table-td"><input value={row.procedure_name} onChange={(e) => upd(setSurgeries)(i, 'procedure_name', e.target.value)} placeholder="Procedure name" className="field-input" /></td>
                  <td className="table-td"><input type="date" value={row.date} onChange={(e) => upd(setSurgeries)(i, 'date', e.target.value)} className="field-input" /></td>
                  <td className="table-td"><input value={row.surgeon} onChange={(e) => upd(setSurgeries)(i, 'surgeon', e.target.value)} placeholder="Dr. Name" className="field-input" /></td>
                  <td className="table-td">
                    <select value={row.anaesthesia_type} onChange={(e) => upd(setSurgeries)(i, 'anaesthesia_type', e.target.value)} className="field-select">
                      {ANAESTHESIA.map((a) => <option key={a} value={a}>{a}</option>)}
                    </select>
                  </td>
                  <td className="table-td">{surgeries.length > 1 && <button type="button" onClick={() => setSurgeries(surgeries.filter((_, idx) => idx !== i))} className="btn-danger"><Trash2 size={14} /></button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" onClick={() => setSurgeries([...surgeries, emptySurgery()])} className="btn-ghost mt-2 flex items-center gap-1"><PlusCircle size={14} /> Add Surgery</button>
      </div>

      {/* Blood Transfusions */}
      <div className="form-section">
        <h3 className="section-title">Blood Transfusions / Blood Products</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr>
              <th className="table-th">Product</th>
              <th className="table-th w-24">Volume (mL)</th>
              <th className="table-th w-32">Date</th>
              <th className="table-th w-16">Units</th>
              <th className="table-th w-20">Pre Hb</th>
              <th className="table-th w-20">Post Hb</th>
              <th className="table-th w-10"></th>
            </tr></thead>
            <tbody className="divide-y divide-gray-100">
              {transfusions.map((row, i) => (
                <tr key={i}>
                  <td className="table-td">
                    <select value={row.product_type} onChange={(e) => upd(setTransfusions)(i, 'product_type', e.target.value)} className="field-select">
                      {BLOOD_PROD.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </td>
                  <td className="table-td"><input value={row.volume_ml} onChange={(e) => upd(setTransfusions)(i, 'volume_ml', e.target.value)} placeholder="300" className="field-input" /></td>
                  <td className="table-td"><input type="date" value={row.date} onChange={(e) => upd(setTransfusions)(i, 'date', e.target.value)} className="field-input" /></td>
                  <td className="table-td"><input value={row.units} onChange={(e) => upd(setTransfusions)(i, 'units', e.target.value)} placeholder="2" className="field-input" /></td>
                  <td className="table-td"><input value={row.pre_hb} onChange={(e) => upd(setTransfusions)(i, 'pre_hb', e.target.value)} placeholder="7.2" className="field-input" /></td>
                  <td className="table-td"><input value={row.post_hb} onChange={(e) => upd(setTransfusions)(i, 'post_hb', e.target.value)} placeholder="10.1" className="field-input" /></td>
                  <td className="table-td">{transfusions.length > 1 && <button type="button" onClick={() => setTransfusions(transfusions.filter((_, idx) => idx !== i))} className="btn-danger"><Trash2 size={14} /></button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" onClick={() => setTransfusions([...transfusions, emptyTransfusion()])} className="btn-ghost mt-2 flex items-center gap-1"><PlusCircle size={14} /> Add Transfusion</button>
      </div>

      <StepActions loading={loading} onSave={onSave} />
    </div>
  )
}

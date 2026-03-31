import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { PlusCircle, Trash2 } from 'lucide-react'
import { Field, Input, Select } from '../ui/Field'
import StepActions from '../ui/StepActions'
import { diagnosisApi } from '../../api/client'
import { useFormCtx } from '../../context/FormContext'

const TYPES = ['Primary', 'Comorbidity', 'Complication', 'Procedure-Primary', 'Procedure-Secondary']

const empty = () => ({ description: '', icd10_cm_code: '', cpt_code: '', icd10_pcs_code: '', diagnosis_type: 'Primary', sort_order: 0 })

export default function Step02() {
  const { next, admissionId } = useFormCtx()
  const [rows, setRows]       = useState([empty()])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!admissionId) return
    diagnosisApi(admissionId).getAll().then(({ data }) => {
      if (data.length) setRows(data)
    }).catch(() => {})
  }, [admissionId])

  const add    = () => setRows((r) => [...r, empty()])
  const remove = (i) => setRows((r) => r.filter((_, idx) => idx !== i))
  const update = (i, key, val) => setRows((r) => r.map((row, idx) => idx === i ? { ...row, [key]: val } : row))

  const onSave = async () => {
    const valid = rows.filter((r) => r.description.trim())
    if (!valid.length) { toast.error('Add at least one diagnosis'); return }
    setLoading(true)
    try {
      await diagnosisApi(admissionId).bulkReplace(valid.map((r, i) => ({ ...r, sort_order: i })))
      toast.success('Diagnoses saved')
      next()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Save failed')
    } finally { setLoading(false) }
  }

  return (
    <div>
      <div className="form-section">
        <h3 className="section-title">Diagnosis — ICD-10-CM / CPT Coding</h3>
        <p className="text-xs text-gray-400 mb-4">ICD-10 per CDC NCHS guidelines. Dual coding (ICD-10-CM/PCS) required for inpatient encounters.</p>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th className="table-th w-8">#</th>
                <th className="table-th">Description <span className="text-red-400">*</span></th>
                <th className="table-th w-32">ICD-10-CM</th>
                <th className="table-th w-28">CPT Code</th>
                <th className="table-th w-32">ICD-10-PCS</th>
                <th className="table-th w-44">Type</th>
                <th className="table-th w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((row, i) => (
                <tr key={i} className="bg-white hover:bg-gray-50">
                  <td className="table-td text-gray-400 text-xs">{i + 1}</td>
                  <td className="table-td">
                    <input
                      value={row.description}
                      onChange={(e) => update(i, 'description', e.target.value)}
                      placeholder="Diagnosis description"
                      className="field-input"
                    />
                  </td>
                  <td className="table-td">
                    <input value={row.icd10_cm_code} onChange={(e) => update(i, 'icd10_cm_code', e.target.value)} placeholder="I21.9" className="field-input" />
                  </td>
                  <td className="table-td">
                    <input value={row.cpt_code} onChange={(e) => update(i, 'cpt_code', e.target.value)} placeholder="92928" className="field-input" />
                  </td>
                  <td className="table-td">
                    <input value={row.icd10_pcs_code} onChange={(e) => update(i, 'icd10_pcs_code', e.target.value)} placeholder="0270346" className="field-input" />
                  </td>
                  <td className="table-td">
                    <select value={row.diagnosis_type} onChange={(e) => update(i, 'diagnosis_type', e.target.value)} className="field-select">
                      {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </td>
                  <td className="table-td">
                    {rows.length > 1 && (
                      <button type="button" onClick={() => remove(i)} className="btn-danger"><Trash2 size={14} /></button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button type="button" onClick={add} className="btn-ghost mt-3 flex items-center gap-1">
          <PlusCircle size={14} /> Add Diagnosis
        </button>
      </div>

      <StepActions loading={loading} onSave={onSave} />
    </div>
  )
}

import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { PlusCircle, Trash2, AlertTriangle } from 'lucide-react'
import StepActions from '../ui/StepActions'
import { medicationApi } from '../../api/client'
import { useFormCtx } from '../../context/FormContext'

const ROUTES   = ['Oral', 'IV', 'IM', 'SC', 'Topical', 'Inhaled', 'Rectal', 'Other']
const SEVERITY = ['Mild', 'Moderate', 'Severe']

const emptyMed     = (i) => ({ drug_name: '', dose: '', route: 'Oral', frequency: '', duration: '', special_instructions: '', is_stopped: false, stopped_reason: '', sort_order: i })
const emptyAllergy = ()  => ({ is_allergy_record: true, allergen: '', reaction_type: '', reaction_severity: 'Mild' })

export default function Step07() {
  const { next, admissionId } = useFormCtx()
  const [loading,   setLoading]   = useState(false)
  const [meds,      setMeds]      = useState([emptyMed(0)])
  const [allergies, setAllergies] = useState([emptyAllergy()])

  useEffect(() => {
    if (!admissionId) return
    medicationApi(admissionId).getAll().then(({ data }) => {
      const savedMeds = data.filter((m) => !m.is_allergy_record)
      const savedAlgs = data.filter((m) => m.is_allergy_record)
      if (savedMeds.length) setMeds(savedMeds)
      if (savedAlgs.length) setAllergies(savedAlgs)
    }).catch((e) => {
      toast.error(e.response?.data?.error || 'Could not load medications')
    })
  }, [admissionId])

  const updMed = (i, key, val) => setMeds((r)      => r.map((row, idx) => idx === i ? { ...row, [key]: val } : row))
  const updAlg = (i, key, val) => setAllergies((r) => r.map((row, idx) => idx === i ? { ...row, [key]: val } : row))

  const onSave = async () => {
    const validMeds = meds.filter((m) => m.drug_name.trim())
    const validAlgs = allergies.filter((a) => a.allergen.trim())
    if (!validMeds.length) { toast.error('Add at least one medication'); return }
    setLoading(true)
    try {
      const payload = [
        ...validAlgs.map((a, i) => ({
          ...a,
          drug_name: (a.allergen || a.drug_name || '').trim(),
          sort_order: -(validAlgs.length - i),
        })),
        ...validMeds.map((m, i) => ({ ...m, sort_order: i })),
      ]
      await medicationApi(admissionId).bulkReplace(payload)
      toast.success('Medications saved')
      next()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Save failed')
    } finally { setLoading(false) }
  }

  return (
    <div>
      {/* Allergy Alert */}
      <div className="form-section border-l-4 border-red-400">
        <h3 className="section-title flex items-center gap-2 text-red-600">
          <AlertTriangle size={14} /> Known Allergies / Adverse Drug Reactions
        </h3>
        <div className="space-y-2">
          {allergies.map((row, i) => (
            <div key={i} className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 bg-red-50 rounded-lg">
              <input value={row.allergen} onChange={(e) => updAlg(i, 'allergen', e.target.value)} placeholder="Allergen / Drug" className="field-input" />
              <input value={row.reaction_type} onChange={(e) => updAlg(i, 'reaction_type', e.target.value)} placeholder="Type of reaction" className="field-input" />
              <select value={row.reaction_severity} onChange={(e) => updAlg(i, 'reaction_severity', e.target.value)} className="field-select">
                {SEVERITY.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <div className="flex items-center justify-end">
                {allergies.length > 1 && <button type="button" onClick={() => setAllergies(allergies.filter((_, idx) => idx !== i))} className="btn-danger"><Trash2 size={14} /></button>}
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setAllergies([...allergies, emptyAllergy()])} className="btn-ghost mt-2 flex items-center gap-1 text-red-600">
          <PlusCircle size={14} /> Add Allergy
        </button>
      </div>

      {/* Medications on Discharge */}
      <div className="form-section">
        <h3 className="section-title">Medications on Discharge (Reconciled List)</h3>
        <p className="text-xs text-gray-400 mb-3">Per NHS Medicines Reconciliation standard and Joint Commission NPSG.03.06.01</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr>
              <th className="table-th w-8">#</th>
              <th className="table-th">Drug Name (Generic) <span className="text-red-400">*</span></th>
              <th className="table-th w-24">Dose</th>
              <th className="table-th w-24">Route</th>
              <th className="table-th w-24">Frequency</th>
              <th className="table-th w-24">Duration</th>
              <th className="table-th">Special Instructions</th>
              <th className="table-th w-16">Stopped?</th>
              <th className="table-th w-10"></th>
            </tr></thead>
            <tbody className="divide-y divide-gray-100">
              {meds.map((row, i) => (
                <tr key={i} className={row.is_stopped ? 'bg-gray-50 opacity-60' : 'bg-white'}>
                  <td className="table-td text-gray-400 text-xs">{i + 1}</td>
                  <td className="table-td"><input value={row.drug_name} onChange={(e) => updMed(i, 'drug_name', e.target.value)} placeholder="e.g. Aspirin" className="field-input" /></td>
                  <td className="table-td"><input value={row.dose} onChange={(e) => updMed(i, 'dose', e.target.value)} placeholder="75 mg" className="field-input" /></td>
                  <td className="table-td">
                    <select value={row.route || 'Oral'} onChange={(e) => updMed(i, 'route', e.target.value)} className="field-select">
                      {ROUTES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </td>
                  <td className="table-td"><input value={row.frequency} onChange={(e) => updMed(i, 'frequency', e.target.value)} placeholder="OD / BD" className="field-input" /></td>
                  <td className="table-td"><input value={row.duration} onChange={(e) => updMed(i, 'duration', e.target.value)} placeholder="30 days" className="field-input" /></td>
                  <td className="table-td"><input value={row.special_instructions} onChange={(e) => updMed(i, 'special_instructions', e.target.value)} placeholder="Take after food" className="field-input" /></td>
                  <td className="table-td text-center">
                    <input type="checkbox" checked={row.is_stopped} onChange={(e) => updMed(i, 'is_stopped', e.target.checked)} className="rounded border-gray-300 text-red-500 focus:ring-red-400" />
                  </td>
                  <td className="table-td">
                    {meds.length > 1 && <button type="button" onClick={() => setMeds(meds.filter((_, idx) => idx !== i))} className="btn-danger"><Trash2 size={14} /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" onClick={() => setMeds([...meds, emptyMed(meds.length)])} className="btn-ghost mt-3 flex items-center gap-1">
          <PlusCircle size={14} /> Add Medication
        </button>
      </div>

      <StepActions loading={loading} onSave={onSave} />
    </div>
  )
}

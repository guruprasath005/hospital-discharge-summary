import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { PlusCircle, Trash2 } from 'lucide-react'
import StepActions from '../ui/StepActions'
import { labResultApi, microbiologyApi, imagingApi } from '../../api/client'
import { useFormCtx } from '../../context/FormContext'

const INTERP     = ['Normal', 'Low', 'High', 'Elevated', 'Abnormal', 'Pending']
const STUDY_TYPE = ['X-Ray','CT','MRI','USG','ECG','Echo','Stress Test','Endoscopy','Bronchoscopy','Biopsy','Histopathology','Other']

const DEFAULT_LABS = [
  { test_panel: 'CBC', test_name: 'Haemoglobin (Hb)', unit: 'g/dL', reference_range: '12–16 (F) / 13–17 (M)' },
  { test_panel: 'CBC', test_name: 'WBC', unit: '×10³/µL', reference_range: '4.5–11.0' },
  { test_panel: 'CBC', test_name: 'Platelets', unit: '×10³/µL', reference_range: '150–400' },
  { test_panel: 'Electrolytes', test_name: 'Serum Sodium', unit: 'mEq/L', reference_range: '136–145' },
  { test_panel: 'Electrolytes', test_name: 'Serum Potassium', unit: 'mEq/L', reference_range: '3.5–5.0' },
  { test_panel: 'Renal', test_name: 'Creatinine', unit: 'mg/dL', reference_range: '0.6–1.2' },
  { test_panel: 'Renal', test_name: 'Blood Urea Nitrogen (BUN)', unit: 'mg/dL', reference_range: '7–20' },
  { test_panel: 'Glucose', test_name: 'Random/Fasting Blood Glucose', unit: 'mg/dL', reference_range: '<140/<100' },
  { test_panel: 'Glucose', test_name: 'HbA1c', unit: '%', reference_range: '<5.7 Normal' },
  { test_panel: 'LFT', test_name: 'Total Bilirubin', unit: 'mg/dL', reference_range: '0.3–1.0' },
  { test_panel: 'Inflammation', test_name: 'CRP / ESR / Procalcitonin', unit: '', reference_range: 'Institution specific' },
  { test_panel: 'ABG', test_name: 'pH / pO₂ / pCO₂', unit: '', reference_range: '7.35–7.45 / >80 / 35–45' },
  { test_panel: 'Cardiac', test_name: 'Troponin I/T', unit: 'ng/mL', reference_range: '<0.04' },
].map((r, i) => ({ ...r, admission_value: '', discharge_value: '', interpretation: '', sort_order: i }))

const emptyMicro  = () => ({ specimen_type: '', date_collected: '', organism_isolated: '', sensitivity_pattern: '', action_taken: '' })
const emptyImaging = () => ({ study_type: 'X-Ray', study_date: '', key_findings: '', radiologist_name: '', report_reference: '' })

export default function Step05() {
  const { next, admissionId } = useFormCtx()
  const [loading, setLoading] = useState(false)
  const [labs,    setLabs]    = useState(DEFAULT_LABS)
  const [micro,   setMicro]   = useState([emptyMicro()])
  const [imaging, setImaging] = useState([emptyImaging()])

  useEffect(() => {
    if (!admissionId) return
    Promise.all([
      labResultApi(admissionId).getAll(),
      microbiologyApi(admissionId).getAll(),
      imagingApi(admissionId).getAll(),
    ]).then(([{ data: savedLabs }, { data: savedMicro }, { data: savedImaging }]) => {
      if (savedLabs.length) {
        const byName = Object.fromEntries(savedLabs.map((l) => [l.test_name, l]))
        const merged = DEFAULT_LABS.map((def) => byName[def.test_name] ? { ...def, ...byName[def.test_name] } : def)
        const defaultNames = new Set(DEFAULT_LABS.map((d) => d.test_name))
        const extras = savedLabs.filter((l) => !defaultNames.has(l.test_name))
        setLabs([...merged, ...extras])
      }
      if (savedMicro.length)   setMicro(savedMicro)
      if (savedImaging.length) setImaging(savedImaging)
    }).catch(() => {})
  }, [admissionId])

  const updateLab    = (i, key, val) => setLabs((r)    => r.map((row, idx) => idx === i ? { ...row, [key]: val } : row))
  const updateMicro  = (i, key, val) => setMicro((r)   => r.map((row, idx) => idx === i ? { ...row, [key]: val } : row))
  const updateImaging= (i, key, val) => setImaging((r) => r.map((row, idx) => idx === i ? { ...row, [key]: val } : row))

  const onSave = async () => {
    setLoading(true)
    try {
      await labResultApi(admissionId).bulkReplace(labs.filter((l) => l.admission_value || l.discharge_value))
      const validMicro = micro.filter((m) => m.specimen_type)
      if (validMicro.length) await microbiologyApi(admissionId).bulkReplace(validMicro)
      const validImaging = imaging.filter((m) => m.key_findings)
      if (validImaging.length) await imagingApi(admissionId).bulkReplace(validImaging)
      toast.success('Investigations saved')
      next()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Save failed')
    } finally { setLoading(false) }
  }

  return (
    <div>
      {/* Lab Results */}
      <div className="form-section">
        <h3 className="section-title">Laboratory Investigations</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="table-th">Test / Panel</th>
                <th className="table-th w-28">Adm. Value</th>
                <th className="table-th w-28">Dis. Value</th>
                <th className="table-th w-36">Reference Range</th>
                <th className="table-th w-36">Interpretation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {labs.map((lab, i) => (
                <tr key={i} className="bg-white hover:bg-gray-50">
                  <td className="table-td">
                    <div className="font-medium text-gray-700">{lab.test_name}</div>
                    <div className="text-xs text-gray-400">{lab.test_panel} {lab.unit && `· ${lab.unit}`}</div>
                  </td>
                  <td className="table-td"><input value={lab.admission_value} onChange={(e) => updateLab(i, 'admission_value', e.target.value)} className="field-input" placeholder="—" /></td>
                  <td className="table-td"><input value={lab.discharge_value} onChange={(e) => updateLab(i, 'discharge_value', e.target.value)} className="field-input" placeholder="—" /></td>
                  <td className="table-td text-xs text-gray-500">{lab.reference_range}</td>
                  <td className="table-td">
                    <select value={lab.interpretation} onChange={(e) => updateLab(i, 'interpretation', e.target.value)} className="field-select">
                      <option value="">Select</option>
                      {INTERP.map((v) => <option key={v} value={v}>{v}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Microbiology */}
      <div className="form-section">
        <h3 className="section-title">Microbiology & Culture Reports</h3>
        <div className="space-y-3">
          {micro.map((row, i) => (
            <div key={i} className="grid grid-cols-2 md:grid-cols-5 gap-3 p-3 bg-gray-50 rounded-lg">
              <input value={row.specimen_type} onChange={(e) => updateMicro(i, 'specimen_type', e.target.value)} placeholder="Specimen type" className="field-input" />
              <input value={row.date_collected} onChange={(e) => updateMicro(i, 'date_collected', e.target.value)} type="date" className="field-input" />
              <input value={row.organism_isolated} onChange={(e) => updateMicro(i, 'organism_isolated', e.target.value)} placeholder="Organism isolated" className="field-input" />
              <input value={row.sensitivity_pattern} onChange={(e) => updateMicro(i, 'sensitivity_pattern', e.target.value)} placeholder="Sensitivity pattern" className="field-input" />
              <div className="flex gap-2">
                <input value={row.action_taken} onChange={(e) => updateMicro(i, 'action_taken', e.target.value)} placeholder="Action taken" className="field-input flex-1" />
                {micro.length > 1 && <button type="button" onClick={() => setMicro(micro.filter((_, idx) => idx !== i))} className="btn-danger"><Trash2 size={14} /></button>}
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setMicro([...micro, emptyMicro()])} className="btn-ghost mt-2 flex items-center gap-1">
          <PlusCircle size={14} /> Add Culture
        </button>
      </div>

      {/* Imaging */}
      <div className="form-section">
        <h3 className="section-title">Imaging & Diagnostic Procedures</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="table-th">Study Type</th>
                <th className="table-th w-32">Date</th>
                <th className="table-th">Key Findings</th>
                <th className="table-th w-36">Radiologist</th>
                <th className="table-th w-28">Report Ref.</th>
                <th className="table-th w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {imaging.map((row, i) => (
                <tr key={i}>
                  <td className="table-td">
                    <select value={row.study_type} onChange={(e) => updateImaging(i, 'study_type', e.target.value)} className="field-select">
                      {STUDY_TYPE.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </td>
                  <td className="table-td"><input type="date" value={row.study_date} onChange={(e) => updateImaging(i, 'study_date', e.target.value)} className="field-input" /></td>
                  <td className="table-td"><input value={row.key_findings} onChange={(e) => updateImaging(i, 'key_findings', e.target.value)} placeholder="Key findings..." className="field-input" /></td>
                  <td className="table-td"><input value={row.radiologist_name} onChange={(e) => updateImaging(i, 'radiologist_name', e.target.value)} placeholder="Dr. Name" className="field-input" /></td>
                  <td className="table-td"><input value={row.report_reference} onChange={(e) => updateImaging(i, 'report_reference', e.target.value)} placeholder="Ref #" className="field-input" /></td>
                  <td className="table-td">
                    {imaging.length > 1 && <button type="button" onClick={() => setImaging(imaging.filter((_, idx) => idx !== i))} className="btn-danger"><Trash2 size={14} /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" onClick={() => setImaging([...imaging, emptyImaging()])} className="btn-ghost mt-2 flex items-center gap-1">
          <PlusCircle size={14} /> Add Imaging
        </button>
      </div>

      <StepActions loading={loading} onSave={onSave} />
    </div>
  )
}

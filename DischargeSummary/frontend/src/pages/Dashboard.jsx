import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  Search, Plus, FileText, User,
  Clock, Loader2, ChevronRight, RefreshCw,
  Stethoscope, Activity, AlertCircle
} from 'lucide-react'
import { getPatients, getAllAdmissions, getPdfUrl } from '../api/client'

const DISCHARGE_COLORS = {
  Routine:  'bg-green-100 text-green-700',
  LAMA:     'bg-yellow-100 text-yellow-700',
  Transfer: 'bg-blue-100 text-blue-700',
  Expired:  'bg-red-100 text-red-700',
}

const MODE_COLORS = {
  Emergency:    'bg-red-50 text-red-600',
  Elective:     'bg-blue-50 text-blue-600',
  Transfer:     'bg-purple-50 text-purple-600',
  'OPD Referral': 'bg-gray-50 text-gray-600',
}

/** PDF variants — query `pdfFormat` on GET /admissions/:id/pdf */
const PDF_DOWNLOAD_OPTIONS = [
  {
    pdfFormat: 'DS2025',
    label: 'Detailed clinical discharge',
    description: 'Form DS-2025 — full multi-section document (all vitals, labs, IPC, quality, etc.)',
  },
  {
    pdfFormat: 'HIB_FORMAT_04',
    label: 'NABH hospital discharge summary',
    description: 'D.-HIB FORMAT-04 — concise 1–2 page summary (matches NABH reference layout)',
  },
]

function fmtDate(v) {
  if (!v) return '—'
  return new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function fmtDT(v) {
  if (!v) return '—'
  return new Date(v).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-4">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
        <Icon size={18} />
      </div>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-xl font-bold text-gray-800">{value}</p>
      </div>
    </div>
  )
}

function AdmissionRow({ admission, onPdfDownload, pdfLoadingKey }) {
  const navigate = useNavigate()
  const p = admission.patient || {}

  const runDownload = (pdfFormat) => {
    onPdfDownload(admission.id, pdfFormat)
  }

  return (
    <tr className="hover:bg-gray-50 transition-colors">
      {/* Patient */}
      <td className="table-td">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
            <User size={14} className="text-blue-600" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-medium text-gray-800 text-sm">{p.name || '—'}</p>
            </div>
            <p className="text-xs text-gray-400">{p.mrn || '—'} · {p.age ? `${p.age} yr` : ''} {p.gender || ''}</p>
          </div>
        </div>
      </td>

      {/* Admission date */}
      <td className="table-td">
        <p className="text-sm text-gray-700">{fmtDate(admission.admission_datetime)}</p>
        <p className="text-xs text-gray-400">{admission.ward || '—'} / {admission.bed_no || '—'}</p>
      </td>

      {/* Discharge date */}
      <td className="table-td">
        <p className="text-sm text-gray-700">{fmtDate(admission.discharge_datetime)}</p>
        {admission.length_of_stay_days && (
          <p className="text-xs text-gray-400">{admission.length_of_stay_days} days</p>
        )}
      </td>

      {/* Mode */}
      <td className="table-td">
        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${MODE_COLORS[admission.mode_of_admission] || 'bg-gray-100 text-gray-600'}`}>
          {admission.mode_of_admission || '—'}
        </span>
      </td>

      {/* Discharge type */}
      <td className="table-td">
        {admission.discharge_type ? (
          <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${DISCHARGE_COLORS[admission.discharge_type] || 'bg-gray-100 text-gray-600'}`}>
            {admission.discharge_type}
          </span>
        ) : (
          <span className="text-xs text-gray-400 italic">In progress</span>
        )}
      </td>

      {/* Physician */}
      <td className="table-td">
        <p className="text-sm text-gray-700">{admission.discharging_physician || admission.admitting_physician || '—'}</p>
      </td>

      {/* Actions */}
      <td className="table-td align-top">
        <div className="flex flex-col gap-2 w-[min(100%,28rem)]">
          <button
            onClick={() => navigate(`/form/${admission.id}`)}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors w-fit"
          >
            Edit <ChevronRight size={12} />
          </button>

          <div className="rounded-lg border border-gray-200 bg-white shadow-sm text-left overflow-hidden">
            <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-gray-400 border-b border-gray-100 bg-gray-50/80">
              Download PDF
            </p>
            {PDF_DOWNLOAD_OPTIONS.map((opt) => {
              const key = `${admission.id}:${opt.pdfFormat}`
              const loading = pdfLoadingKey === key
              return (
                <button
                  key={opt.pdfFormat}
                  type="button"
                  disabled={!!pdfLoadingKey}
                  onClick={() => runDownload(opt.pdfFormat)}
                  className="w-full px-3 py-2.5 text-left hover:bg-gray-50 disabled:opacity-50 border-b border-gray-100 last:border-b-0"
                >
                  <div className="flex items-start gap-2">
                    {loading ? (
                      <Loader2 size={14} className="animate-spin text-blue-600 shrink-0 mt-0.5" />
                    ) : (
                      <FileText size={14} className="text-blue-600 shrink-0 mt-0.5" />
                    )}
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-gray-900">{opt.label}</span>
                      <span className="block text-[11px] text-gray-500 mt-0.5 leading-snug">{opt.description}</span>
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </td>
    </tr>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()

  const [admissions,  setAdmissions]  = useState([])
  const [filtered,    setFiltered]    = useState([])
  const [loading,     setLoading]     = useState(true)
  const [search,      setSearch]      = useState('')
  const [pdfLoading, setPdfLoading] = useState(null) // `${admissionId}:${pdfFormat}` while generating

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getAllAdmissions()
      setAdmissions(res.data)
      setFiltered(res.data)
    } catch {
      toast.error('Failed to load admissions')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  // Client-side search across patient name, MRN, ward, physician
  useEffect(() => {
    if (!search.trim()) { setFiltered(admissions); return }
    const q = search.toLowerCase()
    setFiltered(admissions.filter((a) => {
      const p = a.patient || {}
      return (
        p.name?.toLowerCase().includes(q) ||
        p.mrn?.toLowerCase().includes(q) ||
        a.ward?.toLowerCase().includes(q) ||
        a.admitting_physician?.toLowerCase().includes(q) ||
        a.discharging_physician?.toLowerCase().includes(q) ||
        a.mode_of_admission?.toLowerCase().includes(q)
      )
    }))
  }, [search, admissions])

  const handlePdfDownload = async (admissionId, pdfFormat) => {
    const key = `${admissionId}:${pdfFormat}`
    setPdfLoading(key)
    try {
      const url = getPdfUrl(admissionId, pdfFormat)
      const res = await fetch(url)
      if (!res.ok) throw new Error('PDF generation failed')
      const blob = await res.blob()
      const tag = pdfFormat === 'HIB_FORMAT_04' ? 'HIB04' : 'DS2025'
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `DischargeSummary_${tag}_${admissionId.slice(0, 8)}.pdf`
      link.click()
      URL.revokeObjectURL(link.href)
      toast.success('PDF downloaded')
    } catch (e) {
      toast.error('PDF generation failed — check Ollama is running')
    } finally {
      setPdfLoading(null)
    }
  }

  // Stats
  const total    = admissions.length
  const active   = admissions.filter((a) => !a.discharge_datetime).length
  const routine  = admissions.filter((a) => a.discharge_type === 'Routine').length
  const emergency= admissions.filter((a) => a.mode_of_admission === 'Emergency').length

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <header className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-base font-bold text-gray-900">Discharge Summary System</h1>
          <p className="text-xs text-gray-400">DS-2025 or HIB FORMAT-04 (NABH-style) discharge documentation</p>
        </div>
        <button
          onClick={() => navigate('/form/new')}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={15} /> New Discharge Summary
        </button>
      </header>

      <div className="px-8 py-6 max-w-7xl mx-auto">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <StatCard icon={Activity}    label="Total Admissions"   value={total}     color="bg-blue-100 text-blue-600" />
          <StatCard icon={Clock}       label="Active / In-Patient" value={active}   color="bg-yellow-100 text-yellow-600" />
          <StatCard icon={Stethoscope} label="Routine Discharges"  value={routine}  color="bg-green-100 text-green-600" />
          <StatCard icon={AlertCircle} label="Emergency Admits"    value={emergency} color="bg-red-100 text-red-600" />
        </div>

        {/* Search + Refresh */}
        <div className="flex items-center gap-3 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by patient name, MRN, ward, physician…"
              className="field-input pl-9"
            />
          </div>
          <button onClick={load} className="btn-secondary flex items-center gap-1.5">
            <RefreshCw size={13} /> Refresh
          </button>
          <p className="text-sm text-gray-400 ml-auto">
            {filtered.length} of {total} records
          </p>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-gray-400 gap-2">
              <Loader2 size={18} className="animate-spin" /> Loading admissions…
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <FileText size={36} className="mb-3 text-gray-300" />
              <p className="font-medium text-gray-500">
                {search ? 'No results match your search' : 'No admissions yet'}
              </p>
              {!search && (
                <button onClick={() => navigate('/form/new')} className="btn-primary mt-4 flex items-center gap-2">
                  <Plus size={14} /> Create First Summary
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="table-th">Patient</th>
                    <th className="table-th">Admission</th>
                    <th className="table-th">Discharge</th>
                    <th className="table-th">Mode</th>
                    <th className="table-th">Status</th>
                    <th className="table-th">Physician</th>
                    <th className="table-th">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.map((adm) => (
                    <AdmissionRow
                      key={adm.id}
                      admission={adm}
                      onPdfDownload={handlePdfDownload}
                      pdfLoadingKey={pdfLoading}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

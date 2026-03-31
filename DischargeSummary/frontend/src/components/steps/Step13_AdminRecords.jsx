import { useForm } from 'react-hook-form'
import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { FileText, CheckCircle2, Sparkles, Loader2 } from 'lucide-react'
import { Field, Input, Select } from '../ui/Field'
import StepActions from '../ui/StepActions'
import { adminRecordApi, getPdfUrl } from '../../api/client'
import api from '../../api/client' // used for generate-narratives POST
import { useFormCtx } from '../../context/FormContext'

const CLAIM_STATUS = ['Submitted', 'Pending', 'Approved', 'Rejected', 'NA']
const YNA          = ['Yes', 'No', 'NA']

function CheckField({ label, name, dateField, register }) {
  return (
    <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
      <input type="checkbox" {...register(name)} className="mt-0.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
      <div className="flex-1">
        <p className="text-sm text-gray-700">{label}</p>
        {dateField && (
          <div className="mt-1"><input type="date" {...register(dateField)} className="field-input text-xs" /></div>
        )}
      </div>
    </div>
  )
}

export default function Step13() {
  const { admissionId } = useFormCtx()
  const [loading, setLoading] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [pdfLoading, setPdfLoading] = useState(null) // 'DS2025' | 'HIB_FORMAT_04'
  const [done, setDone] = useState(false)
  const { register, handleSubmit, reset } = useForm()

  useEffect(() => {
    if (!admissionId) return
    const fmtDate = (v) => v ? new Date(v).toISOString().slice(0, 10) : ''
    adminRecordApi(admissionId).get().then(({ data }) => {
      reset({
        summary_sent_to_gp:      data.summary_sent_to_gp,
        summary_sent_date:       fmtDate(data.summary_sent_date),
        copy_given_to_patient:   data.copy_given_to_patient,
        copy_given_date:         fmtDate(data.copy_given_date),
        ehr_updated:             data.ehr_updated,
        icd_coded:               data.icd_coded,
        icd_coder:               data.icd_coder,
        drg_code:                data.drg_code,
        insurance_claim_status:  data.insurance_claim_status,
        insurance_claim_ref:     data.insurance_claim_ref,
        mm_review_flagged:       data.mm_review_flagged,
        mm_review_date:          fmtDate(data.mm_review_date),
        organ_donation_docs:     data.organ_donation_docs,
      })
    }).catch(() => {})
  }, [admissionId])

  const onSave = handleSubmit(async (data) => {
    setLoading(true)
    try {
      await adminRecordApi(admissionId).upsert(data)
      toast.success('Records saved! Ready to generate PDF.')
      setDone(true)
    } catch (e) {
      toast.error(e.response?.data?.error || 'Save failed')
    } finally { setLoading(false) }
  })

  const generatePreview = async () => {
    setAiLoading(true)
    try {
      await api.post(`/admissions/${admissionId}/generate-narratives`)
      toast.success('AI narratives ready — they will appear in your PDF.')
    } catch (e) {
      toast.error('Ollama failed — make sure ollama serve is running')
    } finally { setAiLoading(false) }
  }

  const downloadPdf = async (pdfFormat) => {
    setPdfLoading(pdfFormat)
    try {
      const url = getPdfUrl(admissionId, pdfFormat)
      const res = await fetch(url)
      if (!res.ok) throw new Error('PDF failed')
      const blob = await res.blob()
      const tag = pdfFormat === 'HIB_FORMAT_04' ? 'HIB04' : 'DS2025'
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `DischargeSummary_${tag}_${String(admissionId).slice(0, 8)}.pdf`
      link.click()
      URL.revokeObjectURL(link.href)
      toast.success('PDF downloaded')
    } catch (e) {
      toast.error('PDF generation failed — check Ollama is running')
    } finally {
      setPdfLoading(null)
    }
  }

  if (done) {
    return (
      <div className="form-section flex flex-col items-center justify-center py-16 text-center max-w-lg mx-auto">
        <CheckCircle2 size={56} className="text-green-500 mb-4" />
        <h2 className="text-xl font-semibold text-gray-800 mb-2">Discharge Summary Complete</h2>
        <p className="text-gray-500 mb-6">All 13 sections saved. Choose how to download the PDF (Ollama + Puppeteer — allow 20–40s).</p>
        <div className="flex gap-3 justify-center flex-wrap mb-6">
          <button type="button" onClick={generatePreview} disabled={aiLoading} className="btn-secondary flex items-center gap-2">
            {aiLoading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} className="text-purple-500" />}
            Preview AI Narratives
          </button>
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-2 w-full text-left">Download PDF</p>
        <div className="w-full space-y-2 text-left">
          <button
            type="button"
            disabled={!!pdfLoading}
            onClick={() => downloadPdf('DS2025')}
            className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-left hover:bg-gray-50 disabled:opacity-50"
          >
            <span className="flex items-start gap-2">
              {pdfLoading === 'DS2025' ? <Loader2 size={16} className="animate-spin text-blue-600 shrink-0 mt-0.5" /> : <FileText size={16} className="text-blue-600 shrink-0 mt-0.5" />}
              <span>
                <span className="block text-sm font-semibold text-gray-900">Detailed clinical discharge</span>
                <span className="block text-xs text-gray-500 mt-0.5">Form DS-2025 — full documentation (CDC · NHS · NIH · NABH references)</span>
              </span>
            </span>
          </button>
          <button
            type="button"
            disabled={!!pdfLoading}
            onClick={() => downloadPdf('HIB_FORMAT_04')}
            className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-left hover:bg-gray-50 disabled:opacity-50"
          >
            <span className="flex items-start gap-2">
              {pdfLoading === 'HIB_FORMAT_04' ? <Loader2 size={16} className="animate-spin text-amber-600 shrink-0 mt-0.5" /> : <FileText size={16} className="text-amber-600 shrink-0 mt-0.5" />}
              <span>
                <span className="block text-sm font-semibold text-gray-900">NABH hospital discharge summary</span>
                <span className="block text-xs text-gray-500 mt-0.5">D.-HIB FORMAT-04 — concise 1–2 page summary</span>
              </span>
            </span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="form-section">
        <h3 className="section-title">Administrative & Records Management</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <CheckField label="Discharge summary sent to GP / Referring Doctor" name="summary_sent_to_gp" dateField="summary_sent_date" register={register} />
          <CheckField label="Copy given to patient / guardian" name="copy_given_to_patient" dateField="copy_given_date" register={register} />
          <CheckField label="Electronic Health Record (EHR) updated" name="ehr_updated" register={register} />
          <CheckField label="Medical Records coded (ICD-10 / DRG)" name="icd_coded" register={register} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <Field label="ICD Coder Name">
            <Input register={register('icd_coder')} placeholder="Coder name" />
          </Field>
          <Field label="DRG Code">
            <Input register={register('drg_code')} placeholder="DRG code" />
          </Field>
        </div>
      </div>

      <div className="form-section">
        <h3 className="section-title">Insurance & Clinical Governance</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="Insurance Claim Status">
            <Select register={register('insurance_claim_status')} options={CLAIM_STATUS} placeholder="Select" />
          </Field>
          <Field label="Claim Reference No.">
            <Input register={register('insurance_claim_ref')} placeholder="Ref number" />
          </Field>
          <Field label="M&M Review Flagged">
            <Select register={register('mm_review_flagged')} options={YNA} placeholder="Select" />
          </Field>
          <div><label className="field-label">M&M Review Date</label><input type="date" {...register('mm_review_date')} className="field-input mt-1" /></div>
          <Field label="Organ / Tissue Donation Docs">
            <Select register={register('organ_donation_docs')} options={YNA} placeholder="Select" />
          </Field>
        </div>
      </div>

      <div className="form-section border-blue-200 bg-blue-50">
        <p className="text-xs text-blue-700 font-medium">
          Regulatory Compliance: CDC NHSN 2024 · NHS England Discharge Guidelines 2023 · NIH Clinical Documentation · ICD-10-CM/PCS FY2025 · Joint Commission NPSG<br />
          Data Privacy: HIPAA / GDPR / DPDPA 2023 · Retention: 7 years minimum.
        </p>
      </div>

      <StepActions loading={loading} onSave={onSave} saveLabel="Save & Generate PDF" />
    </div>
  )
}

import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
  headers: { 'Content-Type': 'application/json' },
})

// ── Patients ──────────────────────────────────────────────
export const getPatients    = (search) => api.get('/patients', { params: { search } })
export const getPatient     = (id)     => api.get(`/patients/${id}`)
export const createPatient  = (data)   => api.post('/patients', data)
export const updatePatient  = (id, d)  => api.put(`/patients/${id}`, d)

// ── Admissions ────────────────────────────────────────────
export const getAdmissions   = (patientId) => api.get('/admissions', { params: { patientId } })
export const getAllAdmissions = ()         => api.get('/admissions')
export const getAdmission    = (id)       => api.get(`/admissions/${id}`)
export const createAdmission = (data)     => api.post('/admissions', data)
export const updateAdmission = (id, d)    => api.put(`/admissions/${id}`, d)
/** @param {string} id - admission id @param {'DS2025'|'HIB_FORMAT_04'} [pdfFormat] - layout variant for download */
export const getPdfUrl = (id, pdfFormat) => {
  const base = `${api.defaults.baseURL}/admissions/${id}/pdf`
  if (pdfFormat === 'DS2025' || pdfFormat === 'HIB_FORMAT_04') {
    return `${base}?pdfFormat=${encodeURIComponent(pdfFormat)}`
  }
  return base
}

/** Generate Ollama narratives for an admission — returns { hospitalCourse, dischargeCondition, followupInstructions } */
export const generateNarratives = (id) => api.post(`/admissions/${id}/generate-narratives`)

/** Generate PDF from user-supplied (possibly edited) narratives */
export const generatePdfWithNarratives = (id, narratives, pdfFormat = 'DS2025') =>
  api.post(`/admissions/${id}/pdf`, { narratives, pdfFormat }, { responseType: 'blob' })

// ── Child – list resources (bulk replace supported) ───────
const listRes = (path) => (admId) => ({
  getAll:      ()       => api.get(`/admissions/${admId}/${path}`),
  create:      (data)   => api.post(`/admissions/${admId}/${path}`, data),
  update:      (id, d)  => api.put(`/admissions/${admId}/${path}/${id}`, d),
  remove:      (id)     => api.delete(`/admissions/${admId}/${path}/${id}`),
  bulkReplace: (items)  => api.post(`/admissions/${admId}/${path}/bulk`, items),
})

export const diagnosisApi       = listRes('diagnoses')
export const vitalsApi          = listRes('vitals')
export const labResultApi       = listRes('lab-results')
export const microbiologyApi    = listRes('microbiology')
export const imagingApi         = listRes('imaging')
export const medicationApi      = listRes('medications')

// ── Child – single resources (upsert) ─────────────────────
const singleRes = (path) => (admId) => ({
  get:    ()      => api.get(`/admissions/${admId}/${path}`),
  upsert: (data)  => api.put(`/admissions/${admId}/${path}`, data),
  remove: ()      => api.delete(`/admissions/${admId}/${path}`),
})

export const clinicalHistoryApi   = singleRes('clinical-history')
export const clinicalCourseApi    = singleRes('clinical-course')
export const dischargeStatusApi   = singleRes('discharge-status')
export const infectionControlApi  = singleRes('infection-control')
export const qualitySafetyApi     = singleRes('quality-safety')
export const authorisationApi     = singleRes('authorisation')
export const adminRecordApi       = singleRes('admin-record')

export default api

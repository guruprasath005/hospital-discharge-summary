'use strict';

// Helpers
const fmt   = (v) => v || '—';
const fmtDate = (v) => v ? new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const fmtDT   = (v) => v ? new Date(v).toLocaleString('en-IN',  { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const yesNo   = (v) => v === true || v === 'true' ? 'Yes' : v === false || v === 'false' ? 'No' : v || '—';
const checkmark = (v) => (v === true || v === 'true') ? '✓' : '✗';

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

/** PDF copy — DS-2025 (default) vs NABH HIB FORMAT-04 labelling */
const PDF_SECTIONS_DS2025 = [
  'Section 1 — Patient Identification & Admission Details',
  'Section 2 — Diagnosis',
  'Section 3 — Presenting Complaint & Clinical History',
  'Section 4 — Clinical Examination on Admission',
  'Section 5 — Investigations & Diagnostic Results',
  'Section 6 — Clinical Course & Management',
  'Section 7 — Medication Record',
  'Section 8 & 9 — Condition at Discharge & Follow-Up Plan',
  'Section 10 — Infection Prevention & Control (CDC NHSN)',
  'Section 11 — Quality Indicators & Patient Safety (Joint Commission / NIH)',
  'Section 12 — Authorisation & Signatures',
];

const PDF_SECTIONS_HIB04 = [
  '1. Patient identification & admission / discharge particulars',
  '2. Diagnosis & clinical assessment',
  '3. Presenting illness & history',
  '4. Clinical examination (on admission)',
  '5. Investigations & diagnostic results',
  '6. Hospital course, procedures & consultations',
  '7. Medication record & reconciliation',
  '8. Condition at discharge & follow-up plan',
  '9. Infection prevention & surveillance',
  '10. Quality indicators & patient safety',
  '11. Authorisation & signatures',
];

function pdfSkin(summaryFormat) {
  if (summaryFormat === 'HIB_FORMAT_04') {
    return {
      sections: PDF_SECTIONS_HIB04,
      docTitle: 'HOSPITAL DISCHARGE SUMMARY',
      formLine: 'HIB FORMAT-04 · NABH-aligned hospital discharge summary',
      metaDoc: 'HIB FORMAT-04',
      hospitalSub: 'Medical Records · NABH reference format',
      icdNote: 'Clinical coding per national / institutional policy; map to ICD-10 / procedure codes as applicable.',
      complianceTitle: 'Regulatory & accreditation reference',
      complianceBody:
        'NABH (National Accreditation Board for Hospitals & Healthcare Providers) discharge documentation references · '
        + 'Adapt to institutional SOPs. Data privacy: HIPAA / GDPR / DPDPA 2023 · Retention per policy.',
    };
  }
  return {
    sections: PDF_SECTIONS_DS2025,
    docTitle: 'DISCHARGE SUMMARY',
    formLine: 'Form DS-2025 · Clinical documentation standard v4.1',
    metaDoc: 'Discharge Summary',
    hospitalSub: 'Medical Records · Clinical Documentation',
    icdNote: 'ICD-10 per CDC NCHS guidelines. Dual coding (ICD-10-CM/PCS) for inpatient encounters.',
    complianceTitle: 'Regulatory compliance declaration',
    complianceBody:
      'CDC NHSN Surveillance Standards (2024) · NHS England Discharge Planning Guidelines (2023) · '
      + 'NIH Clinical Documentation Best Practices · ICD-10-CM/PCS FY2025 · Joint Commission NPSG<br>'
      + '<span style="color:var(--muted)">Data privacy: HIPAA / GDPR / DPDPA 2023 · Retention: 7 years minimum.</span>',
  };
}

module.exports = function buildHTML(data, narratives, options = {}) {
  const pdfFormat = options.pdfFormat || data.summary_format || data.summaryFormat || 'DS2025';
  const skin = pdfSkin(pdfFormat);
  const S = skin.sections;
  const { patient: p, admission: a, narratives: n = narratives } = { patient: data.patient, admission: data, narratives };
  const dx   = data.diagnoses     || [];
  const ch   = data.clinical_history || {};
  const vs   = data.vitals         || [];
  const labs = data.lab_results    || [];
  const micro= data.microbiology   || [];
  const img  = data.imaging        || [];
  const cc   = data.clinical_course || {};
  const meds = (data.medications   || []).filter((m) => !m.is_allergy_record);
  const algs = (data.medications   || []).filter((m) =>  m.is_allergy_record);
  const ds   = data.discharge_status || {};
  const ic   = data.infection_control || {};
  const qs   = data.quality_safety || {};
  const auth = data.authorisation  || {};
  const ar   = data.admin_record   || {};

  const admVitals = vs.find((v) => v.recorded_at === 'Admission') || {};
  const disVitals = vs.find((v) => v.recorded_at === 'Discharge') || {};

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Serif:wght@500;600;700&display=swap" rel="stylesheet">
<style>
  :root {
    --ink: #0f172a;
    --ink-soft: #334155;
    --muted: #64748b;
    --line: #e2e8f0;
    --line-strong: #cbd5e1;
    --surface: #f8fafc;
    --surface-warm: #fafaf9;
    --brand: #0c4a6e;
    --brand-700: #0e7490;
    --accent: #0369a1;
    --danger: #b91c1c;
    --danger-bg: #fef2f2;
    --success: #047857;
    --radius: 2px;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    font-family: 'IBM Plex Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-size: 8.75pt;
    line-height: 1.45;
    color: var(--ink);
    background: #fff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .page {
    width: 210mm;
    min-height: 297mm;
    padding: 11mm 13mm 12mm;
    margin: 0 auto;
    position: relative;
  }
  @media print {
    .page { padding: 9mm 11mm 11mm; }
  }
  /*
   * Top gutter on every sheet after page 1 (covers both odd & even).
   * Headless Chrome PDF often ignores @page :left / :right, so we do not rely on them.
   */
  @page {
    size: A4;
    margin-top: 12mm;
    margin-right: 0;
    margin-bottom: 0;
    margin-left: 0;
  }
  @page :first {
    margin-top: 0;
  }

  /* Top rule */
  .page::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: linear-gradient(90deg, var(--brand) 0%, var(--brand-700) 45%, #0ea5e9 100%);
  }

  /* Header */
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    padding-bottom: 12px;
    margin-bottom: 0;
    border-bottom: 1px solid var(--line);
  }
  .hospital-name {
    font-family: 'IBM Plex Serif', Georgia, 'Times New Roman', serif;
    font-size: 12.5pt;
    font-weight: 700;
    color: var(--brand);
    letter-spacing: -0.02em;
    line-height: 1.2;
    max-width: 280px;
  }
  .hospital-sub {
    font-size: 7.5pt;
    color: var(--muted);
    margin-top: 4px;
    font-weight: 500;
    letter-spacing: 0.02em;
    text-transform: uppercase;
  }
  .doc-title { text-align: right; flex-shrink: 0; }
  .doc-title h2 {
    font-family: 'IBM Plex Serif', Georgia, serif;
    font-size: 11pt;
    font-weight: 700;
    color: var(--ink);
    letter-spacing: 0.06em;
  }
  .doc-title p {
    font-size: 7pt;
    color: var(--muted);
    margin-top: 3px;
    font-weight: 500;
  }
  .compliance-badges {
    display: flex;
    gap: 5px;
    justify-content: flex-end;
    flex-wrap: wrap;
    margin-top: 6px;
  }
  .badge {
    font-size: 6.5pt;
    padding: 2px 7px;
    border-radius: 2px;
    font-weight: 600;
    letter-spacing: 0.04em;
    border: 1px solid transparent;
  }
  .badge-cdc  { background: #eff6ff; color: #1d4ed8; border-color: #bfdbfe; }
  .badge-nhs  { background: #f0fdf4; color: #15803d; border-color: #bbf7d0; }
  .badge-nih  { background: #fffbeb; color: #b45309; border-color: #fde68a; }
  .badge-nabh { background: #fdf2f8; color: #9d174d; border-color: #fbcfe8; }

  /* Document meta strip */
  .doc-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 20px;
    align-items: center;
    padding: 8px 10px;
    margin-bottom: 12px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-top: none;
    font-size: 7.25pt;
    color: var(--ink-soft);
  }
  .doc-meta strong {
    color: var(--muted);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    font-size: 6.5pt;
    margin-right: 4px;
  }
  .doc-meta span { white-space: nowrap; }

  /* Sections */
  .section {
    margin-bottom: 10px;
    break-inside: avoid;
  }
  .section-header {
    display: flex;
    align-items: center;
    gap: 8px;
    background: linear-gradient(180deg, #f1f5f9 0%, #e8eef4 100%);
    color: var(--brand);
    padding: 5px 10px;
    font-size: 7.5pt;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    border: 1px solid var(--line-strong);
    border-bottom: none;
    border-radius: var(--radius) var(--radius) 0 0;
  }
  .section-header::before {
    content: '';
    width: 3px;
    height: 14px;
    background: var(--accent);
    border-radius: 1px;
    flex-shrink: 0;
  }
  .section-body {
    border: 1px solid var(--line-strong);
    border-top: 1px solid var(--line);
    padding: 10px 11px;
    background: #fff;
    border-radius: 0 0 var(--radius) var(--radius);
  }

  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 18px; }
  .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px 14px; }
  .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px 12px; }
  .grid-6 { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px 10px; }

  .field { margin-bottom: 4px; }
  .field-label {
    font-size: 6.5pt;
    color: var(--muted);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin-bottom: 2px;
  }
  .field-value {
    font-size: 8.5pt;
    color: var(--ink);
    padding-bottom: 2px;
    min-height: 14px;
    border-bottom: 1px solid var(--line);
  }

  /* Tables */
  table { width: 100%; border-collapse: collapse; font-size: 8pt; }
  thead th {
    background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
    color: var(--ink-soft);
    padding: 5px 7px;
    text-align: left;
    border: 1px solid var(--line-strong);
    font-size: 6.75pt;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  td {
    padding: 5px 7px;
    border: 1px solid var(--line);
    vertical-align: top;
    background: #fff;
  }
  tbody tr:nth-child(even) td { background: var(--surface-warm); }

  .subhead {
    font-size: 7pt;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ink-soft);
    margin: 8px 0 4px;
  }

  .narrative {
    font-size: 8.5pt;
    line-height: 1.58;
    color: var(--ink);
    background: var(--surface);
    padding: 8px 12px;
    border-radius: 0 3px 3px 0;
    border: 1px solid var(--line);
    border-left: 3px solid var(--accent);
  }

  .allergy-box {
    background: var(--danger-bg);
    border: 1px solid #fecaca;
    border-radius: 3px;
    padding: 8px 10px;
    margin-bottom: 8px;
  }
  .allergy-box .warn {
    font-size: 7pt;
    font-weight: 700;
    color: var(--danger);
    margin-bottom: 6px;
    letter-spacing: 0.04em;
  }
  .allergy-box table thead th { background: #fff; }

  .checklist {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px 12px;
    font-size: 8pt;
  }
  .check-item { display: flex; align-items: flex-start; gap: 6px; }
  .check-yes { color: var(--success); font-weight: 700; }
  .check-no  { color: var(--muted); }

  .quality-tick { text-align: center; font-size: 10pt; }
  .tick-yes { color: var(--success); }
  .tick-no  { color: #dc2626; }

  .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .sig-box {
    border: 1px solid var(--line-strong);
    border-radius: 3px;
    padding: 8px 10px;
    background: var(--surface);
  }
  .sig-box .sig-title {
    font-size: 7pt;
    font-weight: 700;
    color: var(--brand);
    border-bottom: 1px solid var(--line);
    padding-bottom: 5px;
    margin-bottom: 6px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .sig-line {
    border-bottom: 1px solid var(--ink-soft);
    height: 22px;
    margin-top: 8px;
  }

  .compliance-decl {
    border: 1px solid var(--line-strong);
    border-radius: 3px;
    padding: 8px 10px;
    background: var(--surface);
    font-size: 6.75pt;
    color: var(--ink-soft);
    line-height: 1.5;
    margin-top: 8px;
  }
  .compliance-decl strong {
    color: var(--brand);
    font-size: 7pt;
    letter-spacing: 0.04em;
  }

  .footer {
    margin-top: 14px;
    border-top: 1px solid var(--line-strong);
    padding-top: 8px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 6px;
    font-size: 6.75pt;
    color: var(--muted);
  }
  .footer .confidential {
    font-weight: 700;
    color: var(--danger);
    letter-spacing: 0.06em;
  }

  .page-break {
    page-break-before: always;
  }
  .no-break   { break-inside: avoid; }

  .muted-note { font-size: 6.75pt; color: var(--muted); margin-top: 6px; line-height: 1.4; }

  /* HIB FORMAT-04 — distinct from DS-2025 (amber / NABH reference styling) */
  .pdf-hib-format { --brand: #92400e; --brand-700: #b45309; --accent: #d97706; }
  .pdf-hib-format .page::before {
    background: linear-gradient(90deg, #78350f 0%, #b45309 45%, #f59e0b 100%);
  }
  .pdf-hib-format .section-header {
    background: linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%);
    color: #92400e;
    border-color: #fde68a;
  }
  .pdf-hib-format .section-header::before { background: #d97706; }
  .pdf-hib-format .hospital-name { color: #92400e; }
  .hib-format-banner {
    font-size: 7.5pt;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-align: center;
    padding: 6px 10px;
    margin-bottom: 11px;
    background: #fef3c7;
    border: 1px solid #fbbf24;
    color: #78350f;
    border-radius: 3px;
  }
</style>
</head>
<body class="${pdfFormat === 'HIB_FORMAT_04' ? 'pdf-hib-format' : 'pdf-ds2025'}">
<div class="page">

<!-- ═══ HEADER ════════════════════════════════════════════════════════════ -->
<div class="header">
  <div>
    <div class="hospital-name">Apex Tertiary Care Hospital &amp; Research Institute</div>
    <div class="hospital-sub">${esc(skin.hospitalSub)}</div>
  </div>
  <div class="doc-title">
    <h2>${esc(skin.docTitle)}</h2>
    <p>${esc(skin.formLine)}</p>
    <div class="compliance-badges">
      ${pdfFormat === 'HIB_FORMAT_04'
    ? `<span class="badge badge-nabh">NABH HIB-04</span><span class="badge badge-nhs">Continuity of care</span>`
    : `<span class="badge badge-cdc">CDC</span><span class="badge badge-nhs">NHS</span><span class="badge badge-nih">NIH</span><span class="badge badge-nabh">NABH</span>`}
    </div>
  </div>
</div>

<div class="doc-meta">
  <span><strong>MRN</strong> ${fmt(p?.mrn)}</span>
  <span><strong>Encounter ID</strong> ${a?.id ? String(a.id).slice(0, 8) + '…' : '—'}</span>
  <span><strong>Document</strong> ${esc(skin.metaDoc)}</span>
  <span><strong>Generated</strong> ${new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
</div>

${pdfFormat === 'HIB_FORMAT_04' ? '<div class="hib-format-banner">D.-HIB FORMAT-04 — Hospital Discharge Summary (NABH reference layout)</div>' : ''}

<!-- ═══ SECTION 1 — PATIENT IDENTIFICATION ════════════════════════════════ -->
<div class="section">
  <div class="section-header">${esc(S[0])}</div>
  <div class="section-body">
    <div class="grid-4" style="margin-bottom:6px">
      <div class="field"><div class="field-label">Patient Name</div><div class="field-value"><strong>${fmt(p?.name)}</strong></div></div>
      <div class="field"><div class="field-label">Date of Birth</div><div class="field-value">${fmtDate(p?.date_of_birth)}</div></div>
      <div class="field"><div class="field-label">Age / Gender</div><div class="field-value">${fmt(p?.age)} yrs &nbsp;|&nbsp; ${fmt(p?.gender)}</div></div>
      <div class="field"><div class="field-label">MRN / Hospital ID</div><div class="field-value">${fmt(p?.mrn)}</div></div>
      <div class="field"><div class="field-label">National ID / Aadhaar</div><div class="field-value">${fmt(p?.national_id)}</div></div>
      <div class="field"><div class="field-label">Insurance / Payer ID</div><div class="field-value">${fmt(p?.insurance_payer_id)}</div></div>
      <div class="field" style="grid-column:span 2"><div class="field-label">Address</div><div class="field-value">${fmt(p?.address)}</div></div>
    </div>
    <div class="grid-3" style="margin-bottom:6px">
      <div class="field"><div class="field-label">Emergency Contact</div><div class="field-value">${fmt(p?.emergency_contact_name)}</div></div>
      <div class="field"><div class="field-label">Relationship</div><div class="field-value">${fmt(p?.emergency_contact_relation)}</div></div>
      <div class="field"><div class="field-label">Phone</div><div class="field-value">${fmt(p?.emergency_contact_phone)}</div></div>
    </div>
    <div class="grid-4">
      <div class="field"><div class="field-label">Admission Date &amp; Time</div><div class="field-value">${fmtDT(a.admission_datetime)}</div></div>
      <div class="field"><div class="field-label">Discharge Date &amp; Time</div><div class="field-value">${fmtDT(a.discharge_datetime)}</div></div>
      <div class="field"><div class="field-label">Length of Stay</div><div class="field-value">${fmt(a.length_of_stay_days)} days</div></div>
      <div class="field"><div class="field-label">Ward / Unit / Bed</div><div class="field-value">${fmt(a.ward)} / ${fmt(a.unit)} / ${fmt(a.bed_no)}</div></div>
      <div class="field"><div class="field-label">Admitting Physician</div><div class="field-value">${fmt(a.admitting_physician)}</div></div>
      <div class="field"><div class="field-label">Discharging Physician</div><div class="field-value">${fmt(a.discharging_physician)}</div></div>
      <div class="field"><div class="field-label">Mode of Admission</div><div class="field-value">${fmt(a.mode_of_admission)}</div></div>
      <div class="field"><div class="field-label">Discharge Type</div><div class="field-value">${fmt(a.discharge_type)}</div></div>
      <div class="field" style="grid-column:span 4"><div class="field-label">Reason for Admission</div><div class="field-value">${fmt(a.reason_for_admission)}</div></div>
    </div>
  </div>
</div>

<!-- ═══ SECTION 2 — DIAGNOSIS ══════════════════════════════════════════════ -->
<div class="section">
  <div class="section-header">${esc(S[1])}</div>
  <div class="section-body">
    <table>
      <thead><tr><th>Diagnosis</th><th>ICD-10-CM</th><th>CPT Code</th><th>ICD-10-PCS</th><th>Type</th></tr></thead>
      <tbody>
        ${dx.length ? dx.map((d) => `<tr>
          <td>${fmt(d.description)}</td>
          <td>${fmt(d.icd10_cm_code)}</td>
          <td>${fmt(d.cpt_code)}</td>
          <td>${fmt(d.icd10_pcs_code)}</td>
          <td><strong>${fmt(d.diagnosis_type)}</strong></td>
        </tr>`).join('') : '<tr><td colspan="5" style="color:#9ca3af;text-align:center">No diagnoses recorded</td></tr>'}
      </tbody>
    </table>
    <p class="muted-note">${esc(skin.icdNote)}</p>
  </div>
</div>

<!-- ═══ SECTION 3 — CLINICAL HISTORY ═════════════════════════════════════ -->
<div class="section">
  <div class="section-header">${esc(S[2])}</div>
  <div class="section-body">
    <div class="field" style="margin-bottom:6px"><div class="field-label">Chief Complaint</div><div class="field-value">${fmt(ch.chief_complaint)}</div></div>
    <div class="field" style="margin-bottom:6px"><div class="field-label">History of Present Illness (NIH SOAP format)</div><div class="field-value" style="white-space:pre-wrap;min-height:30px">${fmt(ch.hpi)}</div></div>
    <div class="grid-3" style="margin-bottom:4px">
      <div>
        <div class="field-label" style="font-size:7pt">Past Medical History</div>
        ${(ch.past_medical_history || []).map((h) => `<div style="font-size:8pt;padding:1px 0;border-bottom:0.5px solid #f3f4f6">${h}</div>`).join('') || '<div style="color:#9ca3af;font-size:8pt">—</div>'}
      </div>
      <div>
        <div class="field-label" style="font-size:7pt">Past Surgical History</div>
        ${(ch.past_surgical_history || []).map((h) => `<div style="font-size:8pt;padding:1px 0;border-bottom:0.5px solid #f3f4f6">${h}</div>`).join('') || '<div style="color:#9ca3af;font-size:8pt">—</div>'}
      </div>
      <div>
        <div class="field-label" style="font-size:7pt">Family History</div>
        ${(ch.family_history || []).map((h) => `<div style="font-size:8pt;padding:1px 0;border-bottom:0.5px solid #f3f4f6">${h}</div>`).join('') || '<div style="color:#9ca3af;font-size:8pt">—</div>'}
      </div>
    </div>
    <div class="grid-4" style="margin-top:4px">
      <div class="field"><div class="field-label">Tobacco</div><div class="field-value">${fmt(ch.tobacco_use)}</div></div>
      <div class="field"><div class="field-label">Alcohol</div><div class="field-value">${fmt(ch.alcohol_use)}</div></div>
      <div class="field"><div class="field-label">Substance Use</div><div class="field-value">${ch.substance_use ? `Yes — ${fmt(ch.substance_use_type)}` : 'No'}</div></div>
      <div class="field"><div class="field-label">Occupation</div><div class="field-value">${fmt(ch.occupation)}</div></div>
    </div>
  </div>
</div>

<!-- ═══ SECTION 4 — CLINICAL EXAMINATION ══════════════════════════════════ -->
<div class="section">
  <div class="section-header">${esc(S[3])}</div>
  <div class="section-body">
    <div class="grid-6" style="margin-bottom:6px">
      <div class="field"><div class="field-label">Temp (°C)</div><div class="field-value">${fmt(admVitals.temperature_c)}</div></div>
      <div class="field"><div class="field-label">HR (bpm)</div><div class="field-value">${fmt(admVitals.heart_rate_bpm)}</div></div>
      <div class="field"><div class="field-label">BP (mmHg)</div><div class="field-value">${fmt(admVitals.bp_systolic)}/${fmt(admVitals.bp_diastolic)}</div></div>
      <div class="field"><div class="field-label">RR (/min)</div><div class="field-value">${fmt(admVitals.respiratory_rate)}</div></div>
      <div class="field"><div class="field-label">SpO₂ (%)</div><div class="field-value">${fmt(admVitals.spo2_percent)}</div></div>
      <div class="field"><div class="field-label">GCS (E/V/M)</div><div class="field-value">${fmt(admVitals.gcs_eye)}/${fmt(admVitals.gcs_verbal)}/${fmt(admVitals.gcs_motor)}</div></div>
      <div class="field"><div class="field-label">Height (cm)</div><div class="field-value">${fmt(admVitals.height_cm)}</div></div>
      <div class="field"><div class="field-label">Weight (kg)</div><div class="field-value">${fmt(admVitals.weight_kg)}</div></div>
      <div class="field"><div class="field-label">BMI</div><div class="field-value">${fmt(admVitals.bmi)}</div></div>
      <div class="field"><div class="field-label">BSA (m²)</div><div class="field-value">${fmt(admVitals.bsa)}</div></div>
    </div>
    <div class="grid-3">
      ${['cardiovascular','respiratory','gastrointestinal','neurological','musculoskeletal','genitourinary','skin_lymph'].map((s) =>
        `<div class="field"><div class="field-label">${s.replace('_', ' / ')}</div><div class="field-value">${fmt(admVitals[s + '_exam'])}</div></div>`
      ).join('')}
    </div>
  </div>
</div>

<!-- ═══ SECTION 5 — INVESTIGATIONS ════════════════════════════════════════ -->
<div class="section page-break">
  <div class="section-header">${esc(S[4])}</div>
  <div class="section-body">
    ${labs.filter((l) => l.admission_value || l.discharge_value).length ? `
    <table style="margin-bottom:8px">
      <thead><tr><th>Test / Panel</th><th>Unit</th><th>Adm. Value</th><th>Dis. Value</th><th>Reference Range</th><th>Interpretation</th></tr></thead>
      <tbody>
        ${labs.filter((l) => l.admission_value || l.discharge_value).map((l) => `
        <tr>
          <td><strong>${fmt(l.test_name)}</strong><br><span style="font-size:7pt;color:#6b7280">${fmt(l.test_panel)}</span></td>
          <td>${fmt(l.unit)}</td>
          <td>${fmt(l.admission_value)}</td>
          <td>${fmt(l.discharge_value)}</td>
          <td style="font-size:7.5pt;color:#6b7280">${fmt(l.reference_range)}</td>
          <td style="color:${l.interpretation === 'Normal' ? '#16a34a' : l.interpretation === 'Elevated' || l.interpretation === 'High' ? '#dc2626' : '#1a1a1a'};font-weight:600">${fmt(l.interpretation)}</td>
        </tr>`).join('')}
      </tbody>
    </table>` : '<p style="color:#9ca3af;font-size:8pt">No lab results recorded.</p>'}

    ${micro.filter((m) => m.specimen_type).length ? `
    <div class="subhead">Microbiology &amp; Culture</div>
    <table style="margin-bottom:8px">
      <thead><tr><th>Specimen</th><th>Date</th><th>Organism</th><th>Sensitivity</th><th>Action</th></tr></thead>
      <tbody>
        ${micro.filter((m) => m.specimen_type).map((m) => `<tr>
          <td>${fmt(m.specimen_type)}</td><td>${fmtDate(m.date_collected)}</td>
          <td>${fmt(m.organism_isolated)}</td><td>${fmt(m.sensitivity_pattern)}</td><td>${fmt(m.action_taken)}</td>
        </tr>`).join('')}
      </tbody>
    </table>` : ''}

    ${img.filter((i) => i.key_findings).length ? `
    <div class="subhead">Imaging &amp; Procedures</div>
    <table>
      <thead><tr><th>Study</th><th>Date</th><th>Key Findings</th><th>Radiologist</th><th>Ref.</th></tr></thead>
      <tbody>
        ${img.filter((i) => i.key_findings).map((i) => `<tr>
          <td>${fmt(i.study_type)}</td><td>${fmtDate(i.study_date)}</td>
          <td>${fmt(i.key_findings)}</td><td>${fmt(i.radiologist_name)}</td><td>${fmt(i.report_reference)}</td>
        </tr>`).join('')}
      </tbody>
    </table>` : ''}
  </div>
</div>

<!-- ═══ SECTION 6 — CLINICAL COURSE ═══════════════════════════════════════ -->
<div class="section">
  <div class="section-header">${esc(S[5])}</div>
  <div class="section-body">
    <div class="field-label" style="margin-bottom:4px">Summary of Hospital Course</div>
    <div class="narrative">${fmt(narratives?.hospitalCourse || cc.hospital_course_summary)}</div>

    ${(cc.specialist_consultations || []).filter((c) => c.specialty).length ? `
    <div style="margin-top:6px">
      <div class="subhead">Specialist Consultations</div>
      <table>
        <thead><tr><th>Specialty</th><th>Consultant</th><th>Date</th><th>Recommendation</th></tr></thead>
        <tbody>
          ${cc.specialist_consultations.filter((c) => c.specialty).map((c) => `<tr>
            <td>${fmt(c.specialty)}</td><td>${fmt(c.consultant_name)}</td><td>${fmtDate(c.date)}</td><td>${fmt(c.recommendation)}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>` : ''}

    ${(cc.surgeries || []).filter((s) => s.procedure_name).length ? `
    <div style="margin-top:6px">
      <div class="subhead">Surgeries / Procedures</div>
      <table>
        <thead><tr><th>Procedure</th><th>Date</th><th>Surgeon</th><th>Anaesthesia</th></tr></thead>
        <tbody>
          ${cc.surgeries.filter((s) => s.procedure_name).map((s) => `<tr>
            <td>${fmt(s.procedure_name)}</td><td>${fmtDate(s.date)}</td><td>${fmt(s.surgeon)}</td><td>${fmt(s.anaesthesia_type)}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>` : ''}
  </div>
</div>

<!-- ═══ SECTION 7 — MEDICATIONS ════════════════════════════════════════════ -->
<div class="section">
  <div class="section-header">${esc(S[6])}</div>
  <div class="section-body">
    ${algs.filter((a) => a.allergen).length ? `
    <div class="allergy-box">
      <div class="warn">⚠ KNOWN ALLERGIES / ADVERSE DRUG REACTIONS</div>
      <table>
        <thead><tr><th>Allergen / Drug</th><th>Reaction Type</th><th>Severity</th></tr></thead>
        <tbody>
          ${algs.filter((a) => a.allergen).map((a) => `<tr>
            <td>${fmt(a.allergen)}</td><td>${fmt(a.reaction_type)}</td><td style="color:#dc2626;font-weight:600">${fmt(a.reaction_severity)}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>` : ''}

    <div class="subhead">Medications on Discharge (Reconciled List)</div>
    <table>
      <thead><tr><th>#</th><th>Drug Name (Generic)</th><th>Dose</th><th>Route</th><th>Frequency</th><th>Duration</th><th>Instructions</th></tr></thead>
      <tbody>
        ${meds.filter((m) => m.drug_name).map((m, i) => `<tr style="${m.is_stopped ? 'text-decoration:line-through;color:#9ca3af' : ''}">
          <td>${i + 1}</td><td><strong>${fmt(m.drug_name)}</strong></td>
          <td>${fmt(m.dose)}</td><td>${fmt(m.route)}</td><td>${fmt(m.frequency)}</td><td>${fmt(m.duration)}</td><td>${fmt(m.special_instructions)}</td>
        </tr>`).join('') || '<tr><td colspan="7" style="color:#9ca3af;text-align:center">No medications recorded</td></tr>'}
      </tbody>
    </table>
  </div>
</div>

<!-- ═══ SECTION 8 & 9 — DISCHARGE STATUS & INSTRUCTIONS ══════════════════ -->
<div class="section page-break">
  <div class="section-header">${esc(S[7])}</div>
  <div class="section-body">
    <div class="grid-4" style="margin-bottom:6px">
      <div class="field"><div class="field-label">General Condition</div><div class="field-value"><strong>${fmt(ds.general_condition)}</strong></div></div>
      <div class="field"><div class="field-label">Discharge BP</div><div class="field-value">${fmt(disVitals.bp_systolic)}/${fmt(disVitals.bp_diastolic)} mmHg</div></div>
      <div class="field"><div class="field-label">HR / SpO₂</div><div class="field-value">${fmt(disVitals.heart_rate_bpm)} bpm &nbsp;|&nbsp; ${fmt(disVitals.spo2_percent)}%</div></div>
      <div class="field"><div class="field-label">Wound / Drain</div><div class="field-value">${fmt(disVitals.wound_drain_status)}</div></div>
      <div class="field"><div class="field-label">Mobility</div><div class="field-value">${fmt(ds.mobility_status)}</div></div>
      <div class="field"><div class="field-label">Diet</div><div class="field-value">${fmt(ds.diet_nutrition)}</div></div>
      <div class="field"><div class="field-label">Continence</div><div class="field-value">${fmt(ds.continence)}</div></div>
      <div class="field"><div class="field-label">MMSE</div><div class="field-value">${fmt(ds.mmse_score)} / 30 (${fmt(ds.mmse_interpretation)})</div></div>
    </div>

    <div class="field-label" style="margin-bottom:4px">Discharge Condition (AI-Generated)</div>
    <div class="narrative" style="margin-bottom:8px">${fmt(narratives?.dischargeCondition)}</div>

    <div class="field-label" style="margin-bottom:4px">Follow-Up Instructions (AI-Generated)</div>
    <div class="narrative" style="margin-bottom:8px">${fmt(narratives?.followupInstructions)}</div>

    <div class="checklist" style="margin-bottom:6px">
      <div class="check-item"><span class="${ds.education_diagnosis_explained ? 'check-yes' : 'check-no'}">${checkmark(ds.education_diagnosis_explained)}</span> Diagnosis explained to patient</div>
      <div class="check-item"><span class="${ds.education_medication_counselling ? 'check-yes' : 'check-no'}">${checkmark(ds.education_medication_counselling)}</span> Medication counselling done</div>
      <div class="check-item"><span class="${ds.education_warning_signs ? 'check-yes' : 'check-no'}">${checkmark(ds.education_warning_signs)}</span> Warning signs explained</div>
      <div class="check-item"><span class="${ds.education_dietary_lifestyle ? 'check-yes' : 'check-no'}">${checkmark(ds.education_dietary_lifestyle)}</span> Dietary / lifestyle discussed</div>
      <div class="check-item"><span class="${ds.education_written_instructions ? 'check-yes' : 'check-no'}">${checkmark(ds.education_written_instructions)}</span> Written instructions given (${fmt(ds.education_language)})</div>
      <div class="check-item"><span class="${ds.education_wound_care === 'Yes' ? 'check-yes' : 'check-no'}">${ds.education_wound_care === 'Yes' ? '✓' : '✗'}</span> Wound care instructions given</div>
    </div>

    ${(ds.followup_appointments || []).filter((a) => a.department).length ? `
    <div class="subhead">Follow-Up Appointments</div>
    <table style="margin-bottom:6px">
      <thead><tr><th>Department</th><th>Physician</th><th>Date &amp; Time</th><th>Purpose</th></tr></thead>
      <tbody>
        ${ds.followup_appointments.filter((a) => a.department).map((a) => `<tr>
          <td>${fmt(a.department)}</td><td>${fmt(a.physician)}</td><td>${fmtDT(a.datetime)}</td><td>${fmt(a.purpose)}</td>
        </tr>`).join('')}
      </tbody>
    </table>` : ''}

    ${ds.activity_restrictions || ds.dietary_restrictions ? `
    <div class="grid-2">
      <div class="field"><div class="field-label">Activity Restrictions</div><div class="field-value">${fmt(ds.activity_restrictions)}</div></div>
      <div class="field"><div class="field-label">Dietary Restrictions</div><div class="field-value">${fmt(ds.dietary_restrictions)}</div></div>
    </div>` : ''}
    ${ds.pending_tests ? `<div class="field" style="margin-top:4px"><div class="field-label">Pending Tests / Reports</div><div class="field-value">${fmt(ds.pending_tests)}</div></div>` : ''}
  </div>
</div>

<!-- ═══ SECTION 10 — INFECTION CONTROL ════════════════════════════════════ -->
<div class="section">
  <div class="section-header">${esc(S[8])}</div>
  <div class="section-body">
    <table>
      <thead><tr><th>IPC Parameter</th><th>Status</th><th>Start Date</th><th>End Date</th></tr></thead>
      <tbody>
        <tr><td>CAUTI — Urinary Catheter</td><td>${yesNo(ic.cauti_present)}</td><td>${fmtDate(ic.cauti_start_date)}</td><td>${fmtDate(ic.cauti_end_date)}</td></tr>
        <tr><td>CLABSI — Central Line</td><td>${yesNo(ic.clabsi_present)}</td><td>${fmtDate(ic.clabsi_start_date)}</td><td>${fmtDate(ic.clabsi_end_date)}</td></tr>
        <tr><td>VAP — Mechanical Ventilation</td><td>${yesNo(ic.vap_present)}</td><td>${fmtDate(ic.vap_start_date)}</td><td>${fmtDate(ic.vap_end_date)}</td></tr>
        <tr><td>SSI — Surgical Site Infection</td><td>${yesNo(ic.ssi_noted)}</td><td>${fmtDate(ic.ssi_start_date)}</td><td>${fmtDate(ic.ssi_end_date)}</td></tr>
        <tr><td>Isolation Precautions</td><td>${ic.isolation_required ? fmt(ic.isolation_type) : 'None'}</td><td>${fmtDate(ic.isolation_start_date)}</td><td>${fmtDate(ic.isolation_end_date)}</td></tr>
        <tr><td>MDRO Screening (MRSA/VRE/ESBL)</td><td colspan="3">${fmt(ic.mdro_screening)} ${ic.mdro_screening_date ? `— ${fmtDate(ic.mdro_screening_date)}` : ''}</td></tr>
        <tr><td>Notifiable Disease Reported</td><td colspan="3">${fmt(ic.notifiable_disease_reported)}</td></tr>
      </tbody>
    </table>
  </div>
</div>

<!-- ═══ SECTION 11 — QUALITY & SAFETY ════════════════════════════════════ -->
<div class="section">
  <div class="section-header">${esc(S[9])}</div>
  <div class="section-body">
    <table>
      <thead><tr><th>Parameter</th><th class="quality-tick">Applicable</th><th class="quality-tick">Complied</th></tr></thead>
      <tbody>
        ${[
          ['VTE Prophylaxis', qs.vte_prophylaxis_applicable, qs.vte_prophylaxis_complied],
          ['Fall Risk Assessment', qs.fall_risk_applicable, qs.fall_risk_complied],
          ['Pressure Ulcer Assessment (Braden)', qs.pressure_ulcer_applicable, qs.pressure_ulcer_complied],
          ['Sepsis Bundle Compliance', qs.sepsis_bundle_applicable, qs.sepsis_bundle_complied],
          ['Code Status / Advance Care Planning', qs.code_status_applicable, qs.code_status_complied],
          ['Informed Consent', qs.informed_consent_applicable, qs.informed_consent_complied],
          ['2-Point Patient ID Protocol', qs.patient_id_protocol_applicable, qs.patient_id_protocol_complied],
          ['Pain Assessment', qs.pain_assessment_applicable, qs.pain_assessment_complied],
        ].map(([label, app, comp]) => `<tr>
          <td>${label}</td>
          <td class="quality-tick"><span class="${app ? 'tick-yes' : 'tick-no'}">${app ? '✓' : '—'}</span></td>
          <td class="quality-tick"><span class="${comp ? 'tick-yes' : 'tick-no'}">${comp ? '✓' : '—'}</span></td>
        </tr>`).join('')}
      </tbody>
    </table>
    <div class="grid-3" style="margin-top:5px">
      <div class="field"><div class="field-label">Pain Scale / Score</div><div class="field-value">${fmt(qs.pain_scale_used)} — ${fmt(qs.pain_score)}</div></div>
      <div class="field"><div class="field-label">LACE / Readmission Score</div><div class="field-value">${fmt(qs.readmission_risk_score)}</div></div>
      <div class="field"><div class="field-label">Adverse Event Reported</div><div class="field-value">${fmt(qs.adverse_event_reported)}</div></div>
      <div class="field"><div class="field-label">Advance Directive on File</div><div class="field-value">${yesNo(qs.advance_directive_on_file)}</div></div>
      <div class="field"><div class="field-label">DNAR Status</div><div class="field-value">${fmt(qs.dnar_status)}</div></div>
      <div class="field"><div class="field-label">Surrogate Decision Maker</div><div class="field-value">${fmt(qs.surrogate_decision_maker)}</div></div>
    </div>
  </div>
</div>

<!-- ═══ SECTION 12 — AUTHORISATION ════════════════════════════════════════ -->
<div class="section">
  <div class="section-header">${esc(S[10])}</div>
  <div class="section-body">
    <div class="sig-grid">
      <div class="sig-box">
        <div class="sig-title">Discharging Physician</div>
        <div class="field"><div class="field-label">Name</div><div class="field-value">${fmt(auth.physician_name)}</div></div>
        <div class="field"><div class="field-label">Reg. No. / Dept.</div><div class="field-value">${fmt(auth.physician_reg_no)} &nbsp;·&nbsp; ${fmt(auth.physician_department)}</div></div>
        <div class="field"><div class="field-label">Date &amp; Time</div><div class="field-value">${fmtDT(auth.physician_signed_at)}</div></div>
        <div class="sig-line"></div>
        <div style="font-size:7pt;color:#9ca3af;margin-top:2px;text-align:center">Signature</div>
      </div>
      <div class="sig-box">
        <div class="sig-title">Patient / Legal Guardian Acknowledgement</div>
        <p style="font-size:7.5pt;color:#374151;margin-bottom:4px">I confirm receipt of discharge instructions, medications list, and follow-up schedule.</p>
        <div class="field"><div class="field-label">Name</div><div class="field-value">${fmt(auth.patient_name)}</div></div>
        <div class="field"><div class="field-label">Relationship</div><div class="field-value">${fmt(auth.patient_relationship)}</div></div>
        <div class="sig-line"></div>
        <div style="font-size:7pt;color:#9ca3af;margin-top:2px;text-align:center">Signature &nbsp;&nbsp;&nbsp;&nbsp; Date: ${fmtDT(auth.patient_signed_at)}</div>
      </div>
      <div class="sig-box">
        <div class="sig-title">Senior Resident / Registrar</div>
        <div class="field"><div class="field-label">Name</div><div class="field-value">${fmt(auth.resident_name)}</div></div>
        <div class="sig-line"></div>
        <div style="font-size:7pt;color:#9ca3af;margin-top:2px;text-align:center">Signature &nbsp;&nbsp;&nbsp;&nbsp; Date: ${fmtDT(auth.resident_signed_at)}</div>
      </div>
      <div class="sig-box">
        <div class="sig-title">Nursing In-Charge</div>
        <div class="field"><div class="field-label">Name</div><div class="field-value">${fmt(auth.nurse_name)}</div></div>
        <div class="sig-line"></div>
        <div style="font-size:7pt;color:#9ca3af;margin-top:2px;text-align:center">Signature &nbsp;&nbsp;&nbsp;&nbsp; Date: ${fmtDT(auth.nurse_signed_at)}</div>
      </div>
    </div>
  </div>
</div>

<!-- ═══ COMPLIANCE DECLARATION ════════════════════════════════════════════ -->
<div class="compliance-decl">
  <strong>${esc(skin.complianceTitle)}</strong><br>
  ${skin.complianceBody}
</div>

<!-- ═══ FOOTER ═════════════════════════════════════════════════════════════ -->
<div class="footer">
  <span class="confidential">Confidential — authorised use only</span>
  <span>Apex Tertiary Care Hospital · ${new Date().toLocaleString('en-IN')}</span>
  <span>MRN ${fmt(p?.mrn)}</span>
</div>

</div><!-- end .page -->
</body>
</html>`;
};

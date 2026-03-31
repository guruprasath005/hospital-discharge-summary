'use strict';

/**
 * NABH D.-HIB FORMAT-04 — concise hospital discharge summary (1–2 pages).
 * Does NOT repeat full multi-section clinical documentation.
 */

const fmt = (v) => v || '—';
const fmtDate = (v) =>
  v ? new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const fmtDT = (v) =>
  v
    ? new Date(v).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const HOSPITAL_NAME = 'Apex Tertiary Care Hospital & Research Institute';
const HOSPITAL_ADDRESS = '—'; // Replace with configured address if needed
const HOSPITAL_CONTACT = '—';

function treatmentProvidedParagraph(cc, labs) {
  const parts = [];
  const surgs = (cc?.surgeries || []).filter((s) => s.procedure_name);
  if (surgs.length) {
    parts.push(
      surgs.map((s) => `${s.procedure_name} (${fmtDate(s.date)})`).join('; '),
    );
  }
  const cons = (cc?.specialist_consultations || []).filter((c) => c.specialty);
  if (cons.length) {
    parts.push(`Specialist input: ${cons.map((c) => `${c.specialty}${c.recommendation ? ' — ' + c.recommendation : ''}`).join('; ')}`);
  }
  const notable = (labs || [])
    .filter((l) => l.admission_value || l.discharge_value)
    .slice(0, 5)
    .map((l) => `${l.test_name} ${l.discharge_value || l.admission_value}${l.unit ? ' ' + l.unit : ''}`);
  if (notable.length) parts.push(`Key investigations: ${notable.join('; ')}`);
  const t = parts.join(' ');
  return t || 'As documented in the inpatient record.';
}

function followUpBlock(ds) {
  const appts = (ds?.followup_appointments || []).filter((x) => x.department);
  const refs = (ds?.referrals || []).filter((x) => x.service);
  const lines = [];
  if (appts.length) {
    lines.push(
      appts
        .map((a) => `${a.department}${a.physician ? ' — ' + a.physician : ''}${a.datetime ? ', ' + fmtDT(a.datetime) : ''}${a.purpose ? ' (' + a.purpose + ')' : ''}`)
        .join('; '),
    );
  }
  if (refs.length) {
    lines.push(refs.map((r) => `${r.service}${r.reason ? ' — ' + r.reason : ''}`).join('; '));
  }
  return {
    recommended: lines.length ? lines.join(' ') : 'As advised by the discharging team.',
    nextDate:
      appts[0]?.datetime
        ? fmtDT(appts[0].datetime)
        : appts[0]
          ? 'To be scheduled with ' + fmt(appts[0].department)
          : '—',
    lifestyle: [fmt(ds?.activity_restrictions), fmt(ds?.dietary_restrictions)].filter((x) => x && x !== '—').join('; ') || '—',
  };
}

module.exports = function buildHib04CompactHTML(data, narratives) {
  const p = data.patient || {};
  const a = data;
  const ch = data.clinical_history || {};
  const cc = data.clinical_course || {};
  const ds = data.discharge_status || {};
  const auth = data.authorisation || {};
  const labs = data.lab_results || [];
  const meds = (data.medications || []).filter((m) => !m.is_allergy_record && m.drug_name);
  const algs = (data.medications || []).filter((m) => m.is_allergy_record && m.allergen);
  const n = narratives || {};

  const clinicalSummary = fmt(n.hospitalCourse || cc.hospital_course_summary || ch.hpi || ch.chief_complaint);
  const treatment = treatmentProvidedParagraph(cc, labs);
  const dischargeCondition = fmt(n.dischargeCondition || ds.general_condition || '');
  const fu = followUpBlock(ds);

  const medRows = meds.length
    ? meds
        .filter((m) => !m.is_stopped)
        .map(
          (m, i) =>
            `<tr><td style="padding:3px 6px;border:1px solid #ccc">${i + 1}</td><td style="padding:3px 6px;border:1px solid #ccc"><strong>${esc(m.drug_name)}</strong></td><td style="padding:3px 6px;border:1px solid #ccc">${esc(m.dose)}</td><td style="padding:3px 6px;border:1px solid #ccc">${esc(m.route)}</td><td style="padding:3px 6px;border:1px solid #ccc">${esc(m.frequency)}</td><td style="padding:3px 6px;border:1px solid #ccc">${esc(m.duration)}</td></tr>`,
        )
        .join('')
    : '<tr><td colspan="6" style="padding:6px;border:1px solid #ccc;color:#666">No discharge medications recorded.</td></tr>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'IBM Plex Sans', Arial, sans-serif; font-size: 9.5pt; line-height: 1.45; color: #111; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .wrap { max-width: 190mm; margin: 0 auto; padding: 10mm 14mm 12mm; }
  .doc-title { color: #1e40af; font-size: 15pt; font-weight: 700; margin-bottom: 8px; }
  .intro { font-size: 8.5pt; color: #374151; margin-bottom: 10px; text-align: justify; }
  .intro p { margin-bottom: 6px; }
  .black-bar { background: #111827; color: #fff; font-size: 11pt; font-weight: 700; text-align: center; padding: 8px 10px; margin: 12px 0 14px; letter-spacing: 0.02em; }
  h3 { font-size: 10pt; margin: 12px 0 6px; color: #111827; border-bottom: 1px solid #d1d5db; padding-bottom: 2px; }
  ul.plain { list-style: none; margin: 4px 0 0 0; }
  ul.plain li { margin-bottom: 4px; padding-left: 0; }
  ul.plain li strong { display: inline-block; min-width: 140px; color: #374151; }
  .lines { border-bottom: 1px dotted #9ca3af; min-height: 18px; margin: 4px 0; }
  .block-text { background: #fafafa; border: 1px solid #e5e7eb; padding: 8px 10px; border-radius: 2px; font-size: 9pt; white-space: pre-wrap; }
  table.meds { width: 100%; border-collapse: collapse; font-size: 8.5pt; margin-top: 4px; }
  table.meds th { background: #f3f4f6; text-align: left; padding: 4px 6px; border: 1px solid #ccc; font-weight: 600; }
  ol.follow { margin: 6px 0 0 18px; padding: 0; }
  ol.follow li { margin-bottom: 6px; }
  ol.follow strong { display: block; font-size: 8.5pt; color: #111827; margin-bottom: 2px; }
  .sig { margin-top: 14px; padding-top: 10px; border-top: 1px solid #e5e7eb; }
  .sig-p { font-size: 9pt; margin-bottom: 8px; }
  .line-sig { border-bottom: 1px solid #111; min-height: 22px; max-width: 280px; margin-top: 4px; }
  .disclaimer { margin-top: 16px; padding-top: 10px; border-top: 1px dashed #d1d5db; font-size: 7.5pt; color: #4b5563; text-align: justify; }
  .disclaimer h4 { color: #1e40af; font-size: 8.5pt; margin-bottom: 6px; }
  @page { size: A4; margin: 10mm; }
</style>
</head>
<body>
<div class="wrap">

  <div class="doc-title">Hospital Discharge Summary Format</div>
  <div class="intro">
    <p>This document is a standardized template for recording essential details of the patient’s hospital stay, treatment received, and condition at discharge. It is intended to support continuity of care between hospital teams, primary care, and the patient.</p>
    <p><strong>D.-HIB FORMAT-04</strong> — National Accreditation Board for Hospitals &amp; Healthcare Providers (NABH) reference format for hospital discharge summary.</p>
  </div>

  <div class="black-bar">Hospital Discharge Summary</div>

  <h3>Hospital information</h3>
  <ul class="plain">
    <li><strong>Hospital name</strong> ${esc(HOSPITAL_NAME)}</li>
    <li><strong>Address</strong> ${esc(HOSPITAL_ADDRESS)}</li>
    <li><strong>Contact</strong> ${esc(HOSPITAL_CONTACT)}</li>
  </ul>

  <h3>Patient details</h3>
  <ul class="plain">
    <li><strong>Name</strong> ${esc(p.name)}</li>
    <li><strong>Age / sex</strong> ${fmt(p.age)} yrs &nbsp;·&nbsp; ${esc(p.gender)}</li>
    <li><strong>Patient ID / MRN</strong> ${esc(p.mrn)}</li>
    <li><strong>Date of admission</strong> ${fmtDT(a.admission_datetime)}</li>
    <li><strong>Date of discharge</strong> ${fmtDT(a.discharge_datetime)}</li>
  </ul>

  <h3>Admission details</h3>
  <p style="font-size:8.5pt;color:#374151;margin-bottom:4px"><strong>Reason for admission</strong></p>
  <div class="block-text">${esc(a.reason_for_admission || ch.chief_complaint)}</div>
  <p style="margin-top:8px"><strong>Mode of admission</strong> ${esc(a.mode_of_admission)}${a.discharge_type ? ' &nbsp;·&nbsp; <strong>Discharge type</strong> ' + esc(a.discharge_type) : ''}</p>
  ${algs.length ? `<p style="margin-top:8px;padding:6px 8px;background:#fef2f2;border:1px solid #fecaca;border-radius:2px;font-size:9pt;color:#991b1b"><strong>Known allergies / ADR:</strong> ${algs.map((x) => esc(x.allergen) + (x.reaction_type ? ' — ' + esc(x.reaction_type) : '')).join('; ')}</p>` : ''}

  <h3>Clinical summary</h3>
  <div class="block-text">${esc(clinicalSummary)}</div>

  <h3>Treatment provided</h3>
  <div class="block-text">${esc(treatment)}</div>

  <h3>Discharge condition</h3>
  <div class="block-text">${esc(dischargeCondition)}${ds.mobility_status ? ' Mobility: ' + esc(ds.mobility_status) + '.' : ''}${ds.diet_nutrition ? ' Diet: ' + esc(ds.diet_nutrition) + '.' : ''}</div>

  <h3>Prescribed medications at discharge</h3>
  <table class="meds">
    <thead><tr><th>#</th><th>Medication</th><th>Dose</th><th>Route</th><th>Frequency</th><th>Duration</th></tr></thead>
    <tbody>${medRows}</tbody>
  </table>

  <h3>Follow-up instructions</h3>
  <ol class="follow">
    <li><strong>Recommended follow-up</strong><span class="block-text" style="display:block;margin-top:4px">${esc(fu.recommended)}</span></li>
    <li><strong>Next follow-up date / timing</strong><span class="block-text" style="display:block;margin-top:4px">${esc(fu.nextDate)}</span></li>
    <li><strong>Lifestyle / dietary instructions</strong><span class="block-text" style="display:block;margin-top:4px">${esc(n.followupInstructions || fu.lifestyle)}</span></li>
  </ol>
  ${ds.pending_tests ? `<p style="font-size:8.5pt;margin-top:8px"><strong>Pending reports / tests:</strong> ${esc(ds.pending_tests)}</p>` : ''}

  <div class="sig">
    <h3>Physician’s name and signature</h3>
    <p class="sig-p">${esc(auth.physician_name || a.discharging_physician || a.admitting_physician)}</p>
    <p class="sig-p" style="font-size:8.5pt;color:#4b5563">${esc(auth.physician_reg_no)} ${auth.physician_department ? '· ' + esc(auth.physician_department) : ''}</p>
    <p class="sig-p" style="font-size:8.5pt">Date: ${fmtDT(auth.physician_signed_at)}</p>
    <p style="font-size:8.5pt;margin-top:6px">Signature</p>
    <div class="line-sig"></div>
  </div>

  <div class="sig">
    <h3>Patient acknowledgment signature</h3>
    <p class="sig-p">I acknowledge that I have received and understood the above information.</p>
    <p style="font-size:8.5pt;margin-top:6px">Patient / guardian name: ${esc(auth.patient_name || p.name)} (${esc(auth.patient_relationship || 'Self')})</p>
    <p style="font-size:8.5pt;margin-top:6px">Patient / guardian signature</p>
    <div class="line-sig"></div>
    <p class="sig-p" style="font-size:8.5pt">Date: ${fmtDT(auth.patient_signed_at)}</p>
  </div>

  <div class="disclaimer">
    <h4>Disclaimer</h4>
    <p>The contents are sample references to aid understanding of standards and are not prescribed by NABH as mandatory practices. Healthcare organizations may adapt this format to their scope and local policies. NABH is not liable for issues arising from the use or adaptation of this template.</p>
  </div>

</div>
</body>
</html>`;
};

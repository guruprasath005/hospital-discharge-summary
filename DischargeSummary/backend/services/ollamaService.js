'use strict';

const axios = require('axios');

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const MODEL      = process.env.OLLAMA_MODEL || 'llama3.2:3b-instruct-q4_K_M';

const fmtDate = (v) => v ? new Date(v).toISOString().slice(0, 10) : 'N/A';

// Core call — streaming disabled, returns plain text
async function generate(prompt) {
  const res = await axios.post(`${OLLAMA_URL}/api/generate`, {
    model: MODEL,
    prompt,
    stream: false,
    options: { temperature: 0.3, num_predict: 512 },
  }, { timeout: 120_000 });
  return res.data.response.trim();
}

// ── Section generators ─────────────────────────────────────────────────────

exports.generateHospitalCourse = async (admission) => {
  const dx   = (admission.diagnoses || []).map((d) => `${d.description} (${d.icd10_cm_code || 'N/A'})`).join(', ');
  const labs = (admission.lab_results || [])
    .filter((l) => l.admission_value)
    .map((l) => `${l.test_name}: ${l.admission_value} ${l.unit || ''} (${l.interpretation || ''})`)
    .join('; ');
  const surgeries = (admission.clinical_course?.surgeries || [])
    .map((s) => `${s.procedure_name} on ${s.date} by ${s.surgeon}`)
    .join('; ');

  const prompt = `
You are a clinical documentation assistant. Write a concise, professional hospital course summary for a discharge summary.

Patient: ${admission.patient?.name}, ${admission.patient?.age || ''} yr ${admission.patient?.gender}
Admission: ${admission.mode_of_admission} on ${fmtDate(admission.admission_datetime)}
Discharge: ${fmtDate(admission.discharge_datetime)}, ${admission.length_of_stay_days} days
Diagnoses: ${dx}
Key Labs on Admission: ${labs || 'Not provided'}
Surgeries/Procedures: ${surgeries || 'None'}
Chief Complaint: ${admission.clinical_history?.chief_complaint || 'Not provided'}

Write a 3–5 sentence hospital course narrative in third person. Be factual, clinical, and concise. Do not invent data.
Output only the narrative paragraph, no headings or bullet points.
`.trim();

  return generate(prompt);
};

exports.generateDischargeCondition = async (admission) => {
  const ds = admission.discharge_status;
  const vitals = (admission.vitals || []).find((v) => v.recorded_at === 'Discharge');

  const prompt = `
You are a clinical documentation assistant. Write a brief discharge condition note.

Patient: ${admission.patient?.name}
General Condition: ${ds?.general_condition || 'Stable'}
Mobility: ${ds?.mobility_status || 'Ambulatory'}
Diet: ${ds?.diet_nutrition || 'Oral'}
Discharge BP: ${vitals?.bp_systolic || '—'}/${vitals?.bp_diastolic || '—'} mmHg, HR: ${vitals?.heart_rate_bpm || '—'} bpm, SpO2: ${vitals?.spo2_percent || '—'}%
Wound Status: ${vitals?.wound_drain_status || 'Healed'}

Write 2–3 sentences describing the patient's condition at discharge. Clinical, professional tone. No headings.
`.trim();

  return generate(prompt);
};

exports.generateFollowupInstructions = async (admission) => {
  const ds   = admission.discharge_status;
  const meds = (admission.medications || [])
    .filter((m) => !m.is_allergy_record && !m.is_stopped)
    .map((m) => `${m.drug_name} ${m.dose} ${m.route} ${m.frequency}`)
    .join(', ');
  const appts = (ds?.followup_appointments || [])
    .map((a) => `${a.department} on ${fmtDate(a.datetime)}`)
    .join('; ');

  const prompt = `
You are a clinical documentation assistant. Write patient-friendly follow-up instructions.

Discharge medications: ${meds || 'As prescribed'}
Follow-up appointments: ${appts || 'As advised'}
Activity restrictions: ${ds?.activity_restrictions || 'As tolerated'}
Dietary restrictions: ${ds?.dietary_restrictions || 'Regular diet'}
Pending tests: ${ds?.pending_tests || 'None'}

Write 3–4 clear, patient-friendly sentences about what the patient should do after discharge.
Mention medication compliance, follow-up visits, warning signs to watch for, and diet/activity.
No headings or bullet points. Plain paragraph.
`.trim();

  return generate(prompt);
};

// Master call — generates all 3 narratives in parallel
exports.generateAllNarratives = async (admission) => {
  const [hospitalCourse, dischargeCondition, followupInstructions] = await Promise.all([
    exports.generateHospitalCourse(admission),
    exports.generateDischargeCondition(admission),
    exports.generateFollowupInstructions(admission),
  ]);
  return { hospitalCourse, dischargeCondition, followupInstructions };
};

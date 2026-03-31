#!/usr/bin/env node
'use strict'

/**
 * Interactive seed script for Discharge Summary DB
 * Usage: node seeders/seed.js
 */

const readline = require('readline')
const path     = require('path')

// ── Load models ──────────────────────────────────────────────────────────────
const db = require(path.join(__dirname, '..', 'models'))
const {
  Patient, Admission, Diagnosis, ClinicalHistory, Vitals,
  LabResult, Microbiology, Imaging, ClinicalCourse,
  Medication, DischargeStatus, InfectionControl, QualitySafety,
  Authorisation, AdminRecord,
} = db

// ── Colour helpers ───────────────────────────────────────────────────────────
const c = {
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  cyan:   '\x1b[36m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  red:    '\x1b[31m',
  grey:   '\x1b[90m',
  blue:   '\x1b[34m',
}
const bold   = (s) => `${c.bold}${s}${c.reset}`
const cyan   = (s) => `${c.cyan}${s}${c.reset}`
const green  = (s) => `${c.green}${s}${c.reset}`
const yellow = (s) => `${c.yellow}${s}${c.reset}`
const red    = (s) => `${c.red}${s}${c.reset}`
const grey   = (s) => `${c.grey}${s}${c.reset}`

// ── Random data pools ────────────────────────────────────────────────────────
const MALE_NAMES   = ['Arjun Kumar','Rahul Sharma','Vijay Nair','Suresh Menon','Ravi Krishnan',
                      'Karthik Rajan','Manoj Pillai','Deepak Singh','Anil Verma','Ramesh Iyer']
const FEMALE_NAMES = ['Priya Devi','Meena Sundar','Lakshmi Rao','Kavitha Nair','Sathya Balan',
                      'Deepa Mohan','Anitha Joseph','Rekha Venkat','Divya Prakash','Suma Reddy']
const PHYSICIANS   = ['Dr. Ramesh','Dr. Sunita Sharma','Dr. Praveen Nair','Dr. Kavitha Rao',
                      'Dr. Arun Menon','Dr. Priya Singh','Dr. Samuel Thomas','Dr. Leela Iyer']
const WARDS        = ['Cardiology','Neurology','Orthopedics','General Medicine',
                      'Nephrology','Pulmonology','Gastroenterology','Oncology']
const UNITS        = ['ICU','HDU','General Ward','Step-Down Unit','CCU','NICU']

const DIAGNOSES = [
  { description: 'Acute ST-Elevation Myocardial Infarction', icd10_cm_code: 'I21.9',  cpt_code: '92928', diagnosis_type: 'Primary' },
  { description: 'Type 2 Diabetes Mellitus — Uncontrolled',  icd10_cm_code: 'E11.9',  cpt_code: '99213', diagnosis_type: 'Primary' },
  { description: 'Hypertensive Urgency',                     icd10_cm_code: 'I16.0',  cpt_code: '99214', diagnosis_type: 'Primary' },
  { description: 'Community-Acquired Pneumonia',             icd10_cm_code: 'J18.9',  cpt_code: '99232', diagnosis_type: 'Primary' },
  { description: 'Acute Ischemic Stroke',                    icd10_cm_code: 'I63.9',  cpt_code: '99235', diagnosis_type: 'Primary' },
  { description: 'Chronic Kidney Disease — Stage 3',         icd10_cm_code: 'N18.3',  cpt_code: '99213', diagnosis_type: 'Primary' },
  { description: 'Acute Appendicitis',                       icd10_cm_code: 'K37',    cpt_code: '44950', diagnosis_type: 'Primary' },
  { description: 'Dengue Fever with Thrombocytopenia',       icd10_cm_code: 'A97.0',  cpt_code: '99232', diagnosis_type: 'Primary' },
  { description: 'Hip Fracture — Femoral Neck',              icd10_cm_code: 'S72.00', cpt_code: '27236', diagnosis_type: 'Primary' },
  { description: 'Exacerbation of COPD',                     icd10_cm_code: 'J44.1',  cpt_code: '94640', diagnosis_type: 'Primary' },
]

const COMORBIDITIES = [
  { description: 'Type 2 Diabetes Mellitus',  icd10_cm_code: 'E11.9', diagnosis_type: 'Comorbidity' },
  { description: 'Essential Hypertension',    icd10_cm_code: 'I10',   diagnosis_type: 'Comorbidity' },
  { description: 'Dyslipidaemia',             icd10_cm_code: 'E78.5', diagnosis_type: 'Comorbidity' },
  { description: 'Hypothyroidism',            icd10_cm_code: 'E03.9', diagnosis_type: 'Comorbidity' },
  { description: 'Chronic Kidney Disease',    icd10_cm_code: 'N18.3', diagnosis_type: 'Comorbidity' },
  { description: 'Bronchial Asthma',          icd10_cm_code: 'J45.9', diagnosis_type: 'Comorbidity' },
]

const MEDICATIONS = [
  { drug_name: 'Aspirin',          dose: '75 mg',   route: 'Oral', frequency: 'OD',  duration: '30 days' },
  { drug_name: 'Atorvastatin',     dose: '40 mg',   route: 'Oral', frequency: 'OD',  duration: '90 days' },
  { drug_name: 'Metoprolol',       dose: '25 mg',   route: 'Oral', frequency: 'BD',  duration: '30 days' },
  { drug_name: 'Ramipril',         dose: '5 mg',    route: 'Oral', frequency: 'OD',  duration: '30 days' },
  { drug_name: 'Clopidogrel',      dose: '75 mg',   route: 'Oral', frequency: 'OD',  duration: '12 months' },
  { drug_name: 'Metformin',        dose: '500 mg',  route: 'Oral', frequency: 'BD',  duration: 'Ongoing' },
  { drug_name: 'Insulin Glargine', dose: '10 IU',   route: 'SC',   frequency: 'OD',  duration: 'Ongoing' },
  { drug_name: 'Amlodipine',       dose: '5 mg',    route: 'Oral', frequency: 'OD',  duration: '30 days' },
  { drug_name: 'Pantoprazole',     dose: '40 mg',   route: 'Oral', frequency: 'OD',  duration: '14 days' },
  { drug_name: 'Enoxaparin',       dose: '0.6 mL',  route: 'SC',   frequency: 'BD',  duration: '5 days'  },
  { drug_name: 'Ceftriaxone',      dose: '1 g',     route: 'IV',   frequency: 'BD',  duration: '7 days'  },
  { drug_name: 'Salbutamol',       dose: '100 mcg', route: 'Inhaled', frequency: 'TDS', duration: '7 days' },
]

const ALLERGIES = [
  { allergen: 'Penicillin',   reaction_type: 'Anaphylaxis',       reaction_severity: 'Severe'   },
  { allergen: 'Sulfa drugs',  reaction_type: 'Skin rash / urticaria', reaction_severity: 'Moderate' },
  { allergen: 'Aspirin',      reaction_type: 'Bronchoconstriction', reaction_severity: 'Moderate' },
  { allergen: 'Contrast dye', reaction_type: 'Urticaria',          reaction_severity: 'Mild'     },
]

const PAST_MEDICAL = ['Hypertension','Type 2 Diabetes','Asthma','Hypothyroidism',
                      'Ischemic Heart Disease','CKD Stage 2','Peptic Ulcer Disease','GERD']
const PAST_SURGICAL = ['Appendectomy (2015)','Cholecystectomy (2018)','CABG (2020)',
                       'Right Knee Arthroplasty (2019)','Tonsillectomy (childhood)']
const FAMILY_HISTORY = ['Father — Hypertension','Mother — Type 2 Diabetes',
                        'Sibling — Ischemic Heart Disease','Grandfather — Stroke']

const LAB_PANELS = [
  { test_panel: 'CBC',         test_name: 'Haemoglobin (Hb)',           unit: 'g/dL',    reference_range: '12–17',     adm_low: 7,  adm_high: 16, dis_low: 9,  dis_high: 16 },
  { test_panel: 'CBC',         test_name: 'WBC',                        unit: '×10³/µL', reference_range: '4.5–11.0',  adm_low: 4,  adm_high: 18, dis_low: 4,  dis_high: 14 },
  { test_panel: 'CBC',         test_name: 'Platelets',                  unit: '×10³/µL', reference_range: '150–400',   adm_low: 50, adm_high: 380, dis_low: 80, dis_high: 380 },
  { test_panel: 'Electrolytes',test_name: 'Serum Sodium',               unit: 'mEq/L',   reference_range: '136–145',   adm_low: 128, adm_high: 150, dis_low: 132, dis_high: 148 },
  { test_panel: 'Electrolytes',test_name: 'Serum Potassium',            unit: 'mEq/L',   reference_range: '3.5–5.0',   adm_low: 3.0, adm_high: 5.8, dis_low: 3.4, dis_high: 5.2 },
  { test_panel: 'Renal',       test_name: 'Creatinine',                 unit: 'mg/dL',   reference_range: '0.6–1.2',   adm_low: 0.8, adm_high: 4.5, dis_low: 0.8, dis_high: 3.5 },
  { test_panel: 'Glucose',     test_name: 'Random/Fasting Blood Glucose',unit: 'mg/dL',  reference_range: '<140/<100', adm_low: 80, adm_high: 350, dis_low: 80, dis_high: 250 },
  { test_panel: 'Cardiac',     test_name: 'Troponin I/T',               unit: 'ng/mL',   reference_range: '<0.04',     adm_low: 0.01, adm_high: 5.0, dis_low: 0.01, dis_high: 2.0 },
]

// ── Utility functions ────────────────────────────────────────────────────────
const pick   = (arr) => arr[Math.floor(Math.random() * arr.length)]
const rand   = (min, max, dp = 1) => parseFloat((Math.random() * (max - min) + min).toFixed(dp))
const randInt= (min, max) => Math.floor(Math.random() * (max - min + 1)) + min
const coinFlip = (p = 0.5) => Math.random() < p

const randDate = (startDays, endDays) => {
  const base = new Date()
  base.setDate(base.getDate() - randInt(startDays, endDays))
  return base
}

const mrnCounter = { val: Math.floor(Math.random() * 900) + 100 }
const nextMrn = () => `MRN-2025-${String(++mrnCounter.val).padStart(3, '0')}`

// ── Build random record generators ──────────────────────────────────────────

function buildPatient() {
  const gender = coinFlip() ? 'Male' : 'Female'
  const name   = pick(gender === 'Male' ? MALE_NAMES : FEMALE_NAMES)
  const age    = randInt(18, 80)
  const dob    = new Date()
  dob.setFullYear(dob.getFullYear() - age)
  return {
    name,
    date_of_birth: dob,
    age,
    gender,
    mrn: nextMrn(),
    national_id: `${randInt(1000,9999)}-${randInt(1000,9999)}-${randInt(1000,9999)}`,
    insurance_payer_id: coinFlip(0.6) ? `INS-${randInt(10000,99999)}` : null,
    address: `${randInt(1,200)}, ${pick(['Anna Nagar','T. Nagar','Adyar','Velachery','Tambaram'])}, Chennai - 6000${randInt(10,99)}`,
    emergency_contact_name: pick([...MALE_NAMES, ...FEMALE_NAMES]),
    emergency_contact_relation: pick(['Wife','Husband','Son','Daughter','Father','Mother','Sibling']),
    emergency_contact_phone: `9${randInt(100000000,999999999)}`,
  }
}

function buildAdmission(patientId) {
  const admDate = randDate(30, 180)
  const losDay  = randInt(2, 14)
  const disDate = new Date(admDate)
  disDate.setDate(disDate.getDate() + losDay)
  const physician = pick(PHYSICIANS)
  return {
    patient_id: patientId,
    admission_datetime: admDate,
    discharge_datetime: coinFlip(0.85) ? disDate : null,
    length_of_stay_days: losDay,
    ward: pick(WARDS),
    unit: coinFlip(0.4) ? pick(UNITS) : null,
    bed_no: `B-${randInt(1,50)}`,
    admitting_physician: physician,
    discharging_physician: coinFlip(0.7) ? physician : pick(PHYSICIANS),
    mode_of_admission: pick(['Emergency','Elective','Transfer','OPD Referral']),
    discharge_type: coinFlip(0.85) ? pick(['Routine','LAMA','Transfer','Expired']) : null,
    reason_for_admission: pick([
      'Chest pain with dyspnoea','Fever with altered sensorium',
      'Acute abdominal pain','Traumatic fall with hip pain',
      'Sudden onset weakness — left side','Breathlessness with pedal oedema',
      'Uncontrolled blood sugar with vomiting','High-grade fever with rash',
    ]),
  }
}

function buildDiagnoses(admissionId) {
  const primary = { ...pick(DIAGNOSES), admission_id: admissionId, sort_order: 0 }
  const rows = [primary]
  const numComorbid = randInt(0, 2)
  for (let i = 0; i < numComorbid; i++) {
    rows.push({ ...pick(COMORBIDITIES), admission_id: admissionId, sort_order: i + 1 })
  }
  return rows
}

function buildClinicalHistory(admissionId) {
  const numPMH = randInt(0, 3)
  const numPSH = randInt(0, 2)
  const numFH  = randInt(0, 2)
  return {
    admission_id: admissionId,
    chief_complaint: pick(['Chest pain','Shortness of breath','High fever','Abdominal pain',
                           'Weakness of limbs','Altered sensorium','Palpitations','Dizziness']),
    hpi: `Patient presented with ${pick(['sudden onset','progressive','intermittent','severe'])} ${
      pick(['chest pain','breathlessness','fever','pain'])} for ${randInt(1,7)} days. ${
      pick(['Associated with sweating.','No radiation.','Relieved partially by rest.',
            'Worsened on exertion.','Associated with nausea and vomiting.'])}`,
    past_medical_history:  shuffle([...PAST_MEDICAL]).slice(0, numPMH),
    past_surgical_history: shuffle([...PAST_SURGICAL]).slice(0, numPSH),
    family_history:        shuffle([...FAMILY_HISTORY]).slice(0, numFH),
    tobacco_use:   pick(['Yes','No','Ex']),
    alcohol_use:   pick(['Yes','No','Ex']),
    substance_use: coinFlip(0.1),
    occupation:    pick(['Software Engineer','Teacher','Farmer','Business Owner','Retired','Homemaker','Driver','Doctor']),
    occupational_exposure: coinFlip(0.2) ? pick(['Chemical exposure','Dust','Radiation','None']) : null,
  }
}

function buildVitals(admissionId) {
  const admBpSys  = randInt(100, 180)
  const admBpDia  = randInt(60, 110)
  const disBpSys  = randInt(100, 140)
  const disBpDia  = randInt(60, 90)
  const admHr     = randInt(55, 130)
  const disHr     = randInt(60, 100)
  return [
    {
      admission_id: admissionId, recorded_at: 'Admission',
      temperature_c: rand(36.0, 39.5, 1),
      heart_rate_bpm: admHr, bp_systolic: admBpSys, bp_diastolic: admBpDia,
      respiratory_rate: randInt(14, 28), spo2_percent: rand(88, 99, 1),
      gcs_eye: randInt(2, 4), gcs_verbal: randInt(3, 5), gcs_motor: randInt(4, 6),
      height_cm: randInt(150, 185), weight_kg: rand(45, 95, 1),
      bmi: rand(18, 35, 1), bsa: rand(1.5, 2.1, 2),
      cardiovascular_exam: pick(['S1 S2 heard, no murmurs','Tachycardia present','Bradycardia, regular rhythm','Muffled heart sounds']),
      respiratory_exam:    pick(['Clear bilaterally','Bilateral crepts present','Wheeze on auscultation','Reduced air entry right base']),
      gastrointestinal_exam: pick(['Soft, non-tender','Guarding and rigidity present','Mild epigastric tenderness','Bowel sounds normal']),
      neurological_exam:   pick(['Oriented x3, no focal deficits','Left hemiplegia','GCS 14/15','Restless and confused']),
      musculoskeletal_exam: pick(['No deformity','Right hip tenderness and swelling','Limited ROM knee','Normal tone and power']),
      genitourinary_exam:   coinFlip(0.4) ? 'Catheterised, urine output adequate' : null,
      skin_lymph_exam:      pick(['No rashes, no lymphadenopathy','Maculopapular rash over trunk','Pedal oedema ++','Icterus present']),
      wound_drain_status:   null,
    },
    {
      admission_id: admissionId, recorded_at: 'Discharge',
      temperature_c: rand(36.5, 37.5, 1),
      heart_rate_bpm: disHr, bp_systolic: disBpSys, bp_diastolic: disBpDia,
      respiratory_rate: randInt(14, 20), spo2_percent: rand(95, 99, 1),
      gcs_eye: 4, gcs_verbal: 5, gcs_motor: 6,
      wound_drain_status: pick(['Healed','Healing','Open','Drain in situ']),
    },
  ]
}

function buildLabResults(admissionId) {
  return LAB_PANELS.map((lab, i) => {
    const admVal = rand(lab.adm_low, lab.adm_high, 2)
    const disVal = rand(lab.dis_low, lab.dis_high, 2)
    return {
      admission_id: admissionId,
      test_panel: lab.test_panel, test_name: lab.test_name,
      unit: lab.unit, reference_range: lab.reference_range,
      admission_value: String(admVal),
      discharge_value: String(disVal),
      interpretation: pick(['Normal','Low','High','Elevated','Abnormal']),
      recorded_date: new Date(),
      sort_order: i,
    }
  })
}

function buildMicrobiology(admissionId) {
  if (!coinFlip(0.4)) return []
  return [{
    admission_id: admissionId,
    specimen_type: pick(['Blood','Urine','Sputum','Wound swab','CSF']),
    date_collected: randDate(5, 20),
    organism_isolated: pick(['E. coli','Klebsiella pneumoniae','Staphylococcus aureus',
                              'Streptococcus pneumoniae','No growth','MRSA','Pseudomonas aeruginosa']),
    sensitivity_pattern: pick(['Sensitive to Ceftriaxone','Resistant to Ampicillin',
                                'Pan-sensitive','ESBL producing','Sensitive to Vancomycin']),
    action_taken: pick(['Antibiotic adjusted per sensitivity','Isolation precautions initiated',
                        'Empirical treatment continued','Antibiotic de-escalated']),
  }]
}

function buildImaging(admissionId) {
  const images = []
  if (coinFlip(0.8)) {
    images.push({
      admission_id: admissionId,
      study_type: pick(['X-Ray','CT','ECG','Echo','USG']),
      study_date: randDate(2, 15),
      key_findings: pick([
        'ST elevation in leads V1-V4','Cardiomegaly with pulmonary congestion',
        'Right lower lobe consolidation','No acute intracranial pathology',
        'Gallbladder stones — no complications','Left ventricular hypertrophy',
        'Bilateral infiltrates — ARDS pattern','Normal study',
      ]),
      radiologist_name: pick(PHYSICIANS),
      report_reference: `RPT-${randInt(10000,99999)}`,
    })
  }
  return images
}

function buildClinicalCourse(admissionId) {
  const consultations = coinFlip(0.5) ? [{
    specialty: pick(['Cardiology','Nephrology','Neurology','Pulmonology','Endocrinology']),
    consultant_name: pick(PHYSICIANS),
    date: randDate(2, 10).toISOString().slice(0, 10),
    recommendation: pick(['Continue current management','Titrate medications as per response',
                          'Repeat labs in 48 hours','Recommend early mobilisation']),
  }] : []
  const surgeries = coinFlip(0.3) ? [{
    procedure_name: pick(['Appendectomy','Laparoscopic Cholecystectomy','CABG','Hip Arthroplasty',
                          'Hernia Repair','Debridement','Pleural Tapping']),
    date: randDate(3, 10).toISOString().slice(0, 10),
    surgeon: pick(PHYSICIANS),
    anaesthesia_type: pick(['GA','SA','LA','RA']),
  }] : []
  return {
    admission_id: admissionId,
    hospital_course_summary: `Patient admitted with ${pick(['acute onset','progressive','sudden'])} symptoms. Evaluated and stabilised in ${
      pick(['emergency','ward','ICU'])}. Investigated with labs and imaging. ${
      pick(['Responded well to treatment.','Required ICU monitoring for 48 hours.',
            'Underwent surgical intervention.','Managed conservatively with IV fluids and antibiotics.'])} ${
      pick(['Vitals stable at discharge.','Condition improved significantly.',
            'Patient and family counselled about diagnosis and discharge plan.'])}`,
    specialist_consultations: consultations,
    surgeries,
    blood_transfusions: coinFlip(0.2) ? [{
      product_type: 'PRBC', volume_ml: String(randInt(300, 600)),
      date: randDate(3, 10).toISOString().slice(0, 10),
      units: String(randInt(1, 3)),
      pre_hb: String(rand(5.5, 8.5, 1)),
      post_hb: String(rand(9.0, 11.5, 1)),
    }] : [],
  }
}

function buildMedications(admissionId) {
  const numMeds = randInt(2, 5)
  const selectedMeds = shuffle([...MEDICATIONS]).slice(0, numMeds).map((m, i) => ({
    ...m, admission_id: admissionId,
    is_allergy_record: false, is_stopped: coinFlip(0.1),
    special_instructions: pick([null, 'Take after food', 'Avoid sun exposure',
                                 'Monitor BP before each dose', 'With plenty of water']),
    sort_order: i,
  }))
  const rows = [...selectedMeds]
  if (coinFlip(0.4)) {
    const alg = pick(ALLERGIES)
    rows.unshift({
      admission_id: admissionId,
      is_allergy_record: true,
      drug_name: alg.allergen,
      sort_order: -1,
      ...alg,
    })
  }
  return rows
}

function buildDischargeStatus(admissionId) {
  return {
    admission_id: admissionId,
    general_condition: pick(['Stable','Improving','Critical']),
    mobility_status:   pick(['Ambulatory','Assisted','Bedbound']),
    diet_nutrition:    pick(['Oral','NG','TPN','Modified']),
    continence:        pick(['Continent','Incontinent']),
    mmse_score:        randInt(18, 30),
    mmse_interpretation: pick(['Normal','Impaired']),
    activity_restrictions: coinFlip(0.6) ? pick([
      'No heavy lifting for 6 weeks', 'Bed rest for 1 week, gradual mobilisation',
      'Avoid strenuous activity for 4 weeks', 'Non-weight bearing on right leg for 6 weeks',
    ]) : null,
    dietary_restrictions: coinFlip(0.5) ? pick([
      'Low sodium, low fat diet', 'Diabetic diet — avoid sugars',
      'High protein diet', 'DASH diet for hypertension',
    ]) : null,
    education_diagnosis_explained:    coinFlip(0.9),
    education_written_instructions:   coinFlip(0.8),
    education_language:               pick(['English','Tamil','Hindi']),
    education_medication_counselling: coinFlip(0.85),
    education_warning_signs:          coinFlip(0.85),
    education_dietary_lifestyle:      coinFlip(0.75),
    education_wound_care:             pick(['Yes','No','NA']),
    followup_appointments: [{
      department: pick(WARDS),
      physician:  pick(PHYSICIANS),
      datetime:   new Date(Date.now() + randInt(7, 30) * 86400000).toISOString(),
      purpose:    pick(['Review and labs','ECG + Echo follow-up','Suture removal','HbA1c check']),
    }],
    referrals: coinFlip(0.3) ? [{
      service: pick(['Community Health Centre','Cardiac Rehab','Physiotherapy','Diabetic Clinic']),
      contact: `044-${randInt(20000000, 29999999)}`,
      reason:  pick(['Ongoing cardiac rehab','BP monitoring','Wound dressing','Nutrition counselling']),
    }] : [],
    pending_tests: coinFlip(0.4) ? pick([
      'Final culture sensitivity report awaited',
      'MRI brain report pending',
      'HbA1c report awaited',
      null,
    ]) : null,
  }
}

function buildInfectionControl(admissionId) {
  return {
    admission_id: admissionId,
    cauti_present:  coinFlip(0.2), cauti_start_date: null, cauti_end_date: null,
    clabsi_present: coinFlip(0.1), clabsi_start_date: null, clabsi_end_date: null,
    vap_present:    coinFlip(0.1), vap_start_date: null,    vap_end_date: null,
    ssi_noted:      coinFlip(0.15), ssi_start_date: null,   ssi_end_date: null,
    isolation_required: coinFlip(0.2),
    isolation_type: pick(['Contact','Droplet','Airborne','None']),
    mdro_screening: pick(['Positive','Negative','Pending','Not Done']),
    notifiable_disease_reported: pick(['Yes','No','NA']),
  }
}

function buildQualitySafety(admissionId) {
  const indicators = [
    'vte_prophylaxis','fall_risk','pressure_ulcer','sepsis_bundle',
    'code_status','informed_consent','patient_id_protocol','pain_assessment',
  ]
  const data = { admission_id: admissionId }
  indicators.forEach((k) => {
    data[`${k}_applicable`] = coinFlip(0.8)
    data[`${k}_complied`]   = coinFlip(0.9)
  })
  return {
    ...data,
    pain_scale_used:         pick(['NRS','VAS','FLACC']),
    pain_score:              randInt(0, 10),
    readmission_risk_score:  randInt(1, 15),
    adverse_event_reported:  pick(['Yes','No','NA']),
    advance_directive_on_file: coinFlip(0.3),
    dnar_status:             pick(['Active','Not Active','NA']),
    surrogate_decision_maker: coinFlip(0.3) ? pick([...MALE_NAMES, ...FEMALE_NAMES]) : null,
  }
}

function buildAuthorisation(admissionId) {
  const physician = pick(PHYSICIANS)
  const signedAt  = randDate(0, 5)
  return {
    admission_id: admissionId,
    physician_name:       physician,
    physician_reg_no:     `MCI-${randInt(10000,99999)}`,
    physician_department: pick(WARDS),
    physician_signed_at:  signedAt,
    patient_name:         pick([...MALE_NAMES, ...FEMALE_NAMES]),
    patient_relationship: pick(['Self','Wife','Husband','Son','Daughter','Father']),
    patient_signed_at:    signedAt,
  }
}

function buildAdminRecord(admissionId) {
  return {
    admission_id: admissionId,
    summary_sent_to_gp:    coinFlip(0.7),
    copy_given_to_patient: coinFlip(0.9),
    ehr_updated:           coinFlip(0.95),
    icd_coded:             coinFlip(0.85),
    icd_coder:             coinFlip(0.8) ? pick(['Ramya S','Karthick M','Divya R','Anand P']) : null,
    drg_code:              coinFlip(0.7) ? `DRG-${randInt(100,999)}` : null,
    insurance_claim_status: pick(['Submitted','Pending','Approved','Rejected','NA']),
    mm_review_flagged:     pick(['Yes','No','NA']),
    organ_donation_docs:   pick(['Yes','No','NA']),
  }
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

// ── Validation ────────────────────────────────────────────────────────────────
function validateCount(input) {
  const n = parseInt(input, 10)
  if (isNaN(n) || n < 1 || n > 100) return { ok: false, msg: 'Enter a number between 1 and 100' }
  return { ok: true, val: n }
}

function validateYN(input) {
  const v = input.trim().toLowerCase()
  if (!['y','n','yes','no'].includes(v)) return { ok: false, msg: 'Enter y or n' }
  return { ok: true, val: v.startsWith('y') }
}

// ── Interactive prompts ───────────────────────────────────────────────────────
function prompt(rl, question) {
  return new Promise((resolve) => rl.question(question, (ans) => resolve(ans.trim())))
}

async function askWithValidation(rl, question, validator) {
  while (true) {
    const ans = await prompt(rl, question)
    const result = validator(ans)
    if (result.ok) return result.val
    console.log(red(`  ✗ ${result.msg}`))
  }
}

// ── Seed one patient ──────────────────────────────────────────────────────────
async function seedOne(index, total, partial) {
  const patientData    = buildPatient()
  const patient        = await Patient.create(patientData)
  const admissionData  = buildAdmission(patient.id)
  const admission      = await Admission.create(admissionData)
  const id             = admission.id

  await Diagnosis.bulkCreate(buildDiagnoses(id))
  await ClinicalHistory.create(buildClinicalHistory(id))
  await Vitals.bulkCreate(buildVitals(id))
  await LabResult.bulkCreate(buildLabResults(id))

  const micro   = buildMicrobiology(id)
  if (micro.length)   await Microbiology.bulkCreate(micro)

  const imaging = buildImaging(id)
  if (imaging.length) await Imaging.bulkCreate(imaging)

  await ClinicalCourse.create(buildClinicalCourse(id))
  await Medication.bulkCreate(buildMedications(id))

  if (!partial) {
    await DischargeStatus.create(buildDischargeStatus(id))
    await InfectionControl.create(buildInfectionControl(id))
    await QualitySafety.create(buildQualitySafety(id))
    await Authorisation.create(buildAuthorisation(id))
    await AdminRecord.create(buildAdminRecord(id))
  }

  return { patient, admission }
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log('\n' + bold(cyan('═══════════════════════════════════════════════════')))
  console.log(bold(cyan('  Discharge Summary — Interactive Seed Script')))
  console.log(bold(cyan('═══════════════════════════════════════════════════')) + '\n')

  // Test DB connection
  process.stdout.write(grey('  Connecting to database... '))
  try {
    await db.sequelize.authenticate()
    console.log(green('✓ Connected\n'))
  } catch (e) {
    console.log(red('✗ Failed'))
    console.error(red(`  Error: ${e.message}\n`))
    process.exit(1)
  }

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })

  try {
    // ── Count ──
    const count = await askWithValidation(
      rl,
      `  ${bold('How many patients to seed?')} ${grey('[1–100]')}: `,
      validateCount
    )

    // ── Partial or full ──
    const seedFullChart = await askWithValidation(
      rl,
      `  ${bold('Include sections 8-13 (discharge status through admin & records)?')} ${grey('[y=full / n=sections 1-7 only]')}: `,
      validateYN
    )
    const partial = !seedFullChart

    // ── Clear existing? ──
    const existingCount = await Patient.count()
    let clearFirst = false
    if (existingCount > 0) {
      console.log(yellow(`\n  ⚠  Database already has ${existingCount} patients.`))
      clearFirst = await askWithValidation(
        rl,
        `  ${bold('Clear ALL existing data before seeding?')} ${grey('[y/n]')}: `,
        validateYN
      )
    }

    // ── Confirm ──
    console.log('')
    console.log(grey('  ┌──────────────────────────────────────────────┐'))
    console.log(grey('  │') + bold('  Seed Plan:'))
    console.log(grey('  │') + `    Patients     : ${cyan(count)}`)
    console.log(grey('  │') + `    Data scope   : ${cyan(partial ? 'Sections 1–7 only (partial)' : 'Full 13 sections')}`)
    console.log(grey('  │') + `    Clear first  : ${clearFirst ? red('YES — all existing data will be deleted') : green('No')}`)
    console.log(grey('  └──────────────────────────────────────────────┘\n'))

    const confirmed = await askWithValidation(
      rl,
      `  ${bold('Proceed?')} ${grey('[y/n]')}: `,
      validateYN
    )
    rl.close()

    if (!confirmed) {
      console.log(yellow('\n  Cancelled.\n'))
      process.exit(0)
    }

    // ── Clear ──
    if (clearFirst) {
      process.stdout.write(grey('\n  Clearing existing data... '))
      // Order matters due to FK constraints
      for (const Model of [AdminRecord, Authorisation, QualitySafety, InfectionControl,
                            DischargeStatus, Medication, ClinicalCourse, Imaging,
                            Microbiology, LabResult, Vitals, ClinicalHistory,
                            Diagnosis, Admission, Patient]) {
        await Model.destroy({ where: {}, truncate: false })
      }
      console.log(green('✓ Done'))
    }

    // ── Seed ──
    console.log('')
    const results = []
    for (let i = 0; i < count; i++) {
      process.stdout.write(`  Seeding patient ${cyan(i + 1)} / ${count}  `)
      try {
        const { patient, admission } = await seedOne(i, count, partial)
        results.push({ patient, admission })
        console.log(green('✓') + grey(` ${patient.name} — ${patient.mrn}`))
      } catch (e) {
        console.log(red('✗') + ` ${e.message}`)
      }
    }

    // ── Summary ──
    console.log('\n' + green(bold('═══════════════════════════════════════════════════')))
    console.log(green(bold(`  ✓ Seeded ${results.length} patient(s) successfully`)))
    console.log(green(bold('═══════════════════════════════════════════════════')))
    console.log('')
    console.log(grey('  Sample records:'))
    results.slice(0, 5).forEach(({ patient, admission }) => {
      console.log(grey(`    ${patient.mrn}  ${patient.name.padEnd(22)} ${patient.gender.padEnd(7)} ${admission.ward}  ${admission.mode_of_admission}`))
    })
    if (results.length > 5) console.log(grey(`    ... and ${results.length - 5} more`))
    console.log('')

  } catch (e) {
    rl.close()
    console.error(red(`\n  Unexpected error: ${e.message}`))
    if (process.env.DEBUG) console.error(e.stack)
    process.exit(1)
  } finally {
    await db.sequelize.close()
  }
}

main()

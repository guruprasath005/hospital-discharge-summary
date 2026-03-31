-- =============================================================================
--  DISCHARGE SUMMARY DB — Query Reference
--  Database : discharge_summary_db (PostgreSQL)
--  Generated: 2026-03-31
-- =============================================================================
--  Usage: psql -U guruprasath -d discharge_summary_db -f database_queries.sql
--         or paste individual blocks into psql / DBeaver / TablePlus
-- =============================================================================


-- ─────────────────────────────────────────────────────────────────────────────
-- 1.  TABLE OVERVIEW — row counts for every table
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    tablename,
    n_live_tup AS approx_row_count
FROM pg_stat_user_tables
WHERE schemaname = 'public'
ORDER BY tablename;


-- ─────────────────────────────────────────────────────────────────────────────
-- 2.  SCHEMA EXPLORER — columns, types and nullability per table
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    table_name,
    column_name,
    data_type,
    character_maximum_length AS max_len,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
ORDER BY table_name, ordinal_position;


-- ─────────────────────────────────────────────────────────────────────────────
-- 3.  ENUM VALUES — all custom types defined in the DB
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    t.typname   AS enum_type,
    e.enumlabel AS value,
    e.enumsortorder AS sort
FROM pg_type t
JOIN pg_enum e ON e.enumtypid = t.oid
JOIN pg_catalog.pg_namespace n ON n.oid = t.typnamespace
WHERE n.nspname = 'public'
ORDER BY enum_type, sort;


-- ─────────────────────────────────────────────────────────────────────────────
-- 4.  FOREIGN KEY MAP — relationships between tables
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    tc.table_name  AS child_table,
    kcu.column_name AS fk_column,
    ccu.table_name  AS parent_table,
    ccu.column_name AS pk_column,
    rc.delete_rule
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage ccu
    ON ccu.constraint_name = tc.constraint_name
JOIN information_schema.referential_constraints rc
    ON rc.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
ORDER BY child_table;


-- ─────────────────────────────────────────────────────────────────────────────
-- 5.  ALL PATIENTS (with age calculated live from date_of_birth)
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.id,
    p.name,
    p.mrn,
    p.gender,
    p.date_of_birth,
    DATE_PART('year', AGE(p.date_of_birth::date)) AS age_years,
    p.national_id,
    p.insurance_payer_id,
    p.address,
    p.emergency_contact_name,
    p.emergency_contact_phone,
    p.created_at
FROM patients p
ORDER BY p.created_at DESC;


-- ─────────────────────────────────────────────────────────────────────────────
-- 6.  ALL ADMISSIONS — flat list with patient name inline
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    a.id                    AS admission_id,
    p.name                  AS patient_name,
    p.mrn,
    p.gender,
    a.admission_datetime,
    a.discharge_datetime,
    a.length_of_stay_days,
    a.ward,
    a.unit,
    a.bed_no,
    a.admitting_physician,
    a.discharging_physician,
    a.mode_of_admission,
    a.discharge_type,
    a.reason_for_admission,
    a.summary_format,
    a.created_at
FROM admissions a
JOIN patients p ON p.id = a.patient_id
ORDER BY a.admission_datetime DESC;


-- ─────────────────────────────────────────────────────────────────────────────
-- 7.  FULL DISCHARGE SUMMARY — one patient by MRN
--     Replace 'MRN-2025-001' with the MRN you want to inspect
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.name, p.mrn, p.gender, p.date_of_birth,
    a.admission_datetime, a.discharge_datetime,
    a.length_of_stay_days, a.ward, a.mode_of_admission, a.discharge_type,
    a.reason_for_admission,
    -- section 2
    (SELECT string_agg(description || ' (' || COALESCE(icd10_cm_code,'—') || ') [' || diagnosis_type || ']', '; ' ORDER BY sort_order)
     FROM diagnoses WHERE admission_id = a.id) AS diagnoses,
    -- section 3
    ch.chief_complaint,
    ch.hpi,
    ch.past_medical_history,
    -- section 6
    cc.hospital_course_summary,
    -- section 7
    (SELECT COUNT(*) FROM medications WHERE admission_id = a.id AND is_allergy_record = false)::int AS medication_count,
    -- section 8
    ds.general_condition, ds.mobility_status, ds.diet_nutrition,
    -- section 9
    ds.followup_appointments,
    -- section 10
    ic.isolation_required, ic.mdro_screening,
    -- section 13
    ar.pdf_generated_at
FROM patients p
JOIN admissions a        ON a.patient_id   = p.id
LEFT JOIN clinical_histories ch ON ch.admission_id = a.id
LEFT JOIN clinical_courses   cc ON cc.admission_id = a.id
LEFT JOIN discharge_statuses ds ON ds.admission_id = a.id
LEFT JOIN infection_controls ic ON ic.admission_id = a.id
LEFT JOIN admin_records      ar ON ar.admission_id = a.id
WHERE p.mrn = 'MRN-2025-001';


-- ─────────────────────────────────────────────────────────────────────────────
-- 8.  DIAGNOSIS LIST — all diagnoses across all admissions
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.name        AS patient_name,
    p.mrn,
    a.admission_datetime,
    d.diagnosis_type,
    d.description,
    d.icd10_cm_code,
    d.cpt_code,
    d.icd10_pcs_code,
    d.sort_order
FROM diagnoses d
JOIN admissions a ON a.id = d.admission_id
JOIN patients   p ON p.id = a.patient_id
ORDER BY a.admission_datetime DESC, d.sort_order;


-- ─────────────────────────────────────────────────────────────────────────────
-- 9.  MEDICATIONS ON DISCHARGE — active drugs (not stopped, not allergy)
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.name        AS patient_name,
    p.mrn,
    m.drug_name,
    m.dose,
    m.route,
    m.frequency,
    m.duration,
    m.special_instructions,
    m.is_stopped
FROM medications m
JOIN admissions a ON a.id = m.admission_id
JOIN patients   p ON p.id = a.patient_id
WHERE m.is_allergy_record = false
ORDER BY p.name, m.sort_order;


-- ─────────────────────────────────────────────────────────────────────────────
-- 10. ALLERGY RECORDS — adverse drug reactions flagged per admission
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.name              AS patient_name,
    p.mrn,
    m.allergen,
    m.reaction_type,
    m.reaction_severity,
    a.admission_datetime
FROM medications m
JOIN admissions a ON a.id = m.admission_id
JOIN patients   p ON p.id = a.patient_id
WHERE m.is_allergy_record = true
ORDER BY m.reaction_severity DESC;


-- ─────────────────────────────────────────────────────────────────────────────
-- 11. VITALS COMPARISON — admission vs discharge side by side
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.name AS patient_name, p.mrn,
    adm.temperature_c        AS adm_temp,
    dis.temperature_c        AS dis_temp,
    adm.heart_rate_bpm       AS adm_hr,
    dis.heart_rate_bpm       AS dis_hr,
    adm.bp_systolic || '/' || adm.bp_diastolic  AS adm_bp,
    dis.bp_systolic || '/' || dis.bp_diastolic  AS dis_bp,
    adm.spo2_percent         AS adm_spo2,
    dis.spo2_percent         AS dis_spo2,
    dis.wound_drain_status,
    a.admission_datetime
FROM admissions a
JOIN patients p ON p.id = a.patient_id
LEFT JOIN vitals adm ON adm.admission_id = a.id AND adm.recorded_at = 'Admission'
LEFT JOIN vitals dis ON dis.admission_id = a.id AND dis.recorded_at = 'Discharge'
ORDER BY a.admission_datetime DESC;


-- ─────────────────────────────────────────────────────────────────────────────
-- 12. LAB RESULTS — abnormal values only
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.name         AS patient_name,
    p.mrn,
    lr.test_panel,
    lr.test_name,
    lr.admission_value,
    lr.discharge_value,
    lr.unit,
    lr.reference_range,
    lr.interpretation,
    a.admission_datetime
FROM lab_results lr
JOIN admissions a ON a.id = lr.admission_id
JOIN patients   p ON p.id = a.patient_id
WHERE lr.interpretation IN ('High', 'Low', 'Elevated', 'Abnormal')
ORDER BY a.admission_datetime DESC, lr.sort_order;


-- ─────────────────────────────────────────────────────────────────────────────
-- 13. MICROBIOLOGY — positive cultures only
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.name            AS patient_name,
    p.mrn,
    mb.specimen_type,
    mb.date_collected,
    mb.organism_isolated,
    mb.sensitivity_pattern,
    mb.action_taken
FROM microbiology mb
JOIN admissions a ON a.id = mb.admission_id
JOIN patients   p ON p.id = a.patient_id
WHERE mb.organism_isolated NOT ILIKE '%No growth%'
ORDER BY mb.date_collected DESC;


-- ─────────────────────────────────────────────────────────────────────────────
-- 14. IMAGING — all studies performed
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.name           AS patient_name,
    p.mrn,
    img.study_type,
    img.study_date,
    img.key_findings,
    img.radiologist_name,
    img.report_reference
FROM imaging img
JOIN admissions a ON a.id = img.admission_id
JOIN patients   p ON p.id = a.patient_id
ORDER BY img.study_date DESC;


-- ─────────────────────────────────────────────────────────────────────────────
-- 15. INFECTION CONTROL — HAI flags (CAUTI / CLABSI / VAP / SSI)
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.name     AS patient_name,
    p.mrn,
    a.ward,
    ic.cauti_present,
    ic.clabsi_present,
    ic.vap_present,
    ic.ssi_noted,
    ic.isolation_required,
    ic.isolation_type,
    ic.mdro_screening,
    ic.notifiable_disease_reported
FROM infection_controls ic
JOIN admissions a ON a.id = ic.admission_id
JOIN patients   p ON p.id = a.patient_id
WHERE ic.cauti_present = true
   OR ic.clabsi_present = true
   OR ic.vap_present = true
   OR ic.ssi_noted = true
ORDER BY a.admission_datetime DESC;


-- ─────────────────────────────────────────────────────────────────────────────
-- 16. QUALITY & SAFETY — non-compliant indicators
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.name AS patient_name, p.mrn,
    qs.vte_prophylaxis_applicable,   qs.vte_prophylaxis_complied,
    qs.fall_risk_applicable,         qs.fall_risk_complied,
    qs.sepsis_bundle_applicable,     qs.sepsis_bundle_complied,
    qs.informed_consent_applicable,  qs.informed_consent_complied,
    qs.adverse_event_reported,
    qs.pain_score,
    qs.readmission_risk_score
FROM quality_safeties qs
JOIN admissions a ON a.id = qs.admission_id
JOIN patients   p ON p.id = a.patient_id
WHERE (qs.vte_prophylaxis_applicable = true AND qs.vte_prophylaxis_complied = false)
   OR (qs.informed_consent_applicable = true AND qs.informed_consent_complied = false)
   OR qs.adverse_event_reported = 'Yes'
ORDER BY a.admission_datetime DESC;


-- ─────────────────────────────────────────────────────────────────────────────
-- 17. STATISTICS — admission mode breakdown
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    mode_of_admission,
    COUNT(*)                                          AS total,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 1) AS pct
FROM admissions
GROUP BY mode_of_admission
ORDER BY total DESC;


-- ─────────────────────────────────────────────────────────────────────────────
-- 18. STATISTICS — discharge type breakdown
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    COALESCE(discharge_type, 'In Progress') AS discharge_type,
    COUNT(*) AS total
FROM admissions
GROUP BY discharge_type
ORDER BY total DESC;


-- ─────────────────────────────────────────────────────────────────────────────
-- 19. STATISTICS — average length of stay by ward
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    COALESCE(ward, 'Unknown') AS ward,
    COUNT(*)                  AS admissions,
    ROUND(AVG(length_of_stay_days), 1) AS avg_los_days,
    MIN(length_of_stay_days)           AS min_los,
    MAX(length_of_stay_days)           AS max_los
FROM admissions
WHERE length_of_stay_days IS NOT NULL
GROUP BY ward
ORDER BY avg_los_days DESC;


-- ─────────────────────────────────────────────────────────────────────────────
-- 20. STATISTICS — PDFs generated vs not
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    COUNT(*)                                              AS total_admissions,
    COUNT(ar.pdf_generated_at)                            AS pdfs_generated,
    COUNT(*) - COUNT(ar.pdf_generated_at)                 AS pdfs_pending,
    ROUND(COUNT(ar.pdf_generated_at) * 100.0 / COUNT(*), 1) AS pct_generated
FROM admissions a
LEFT JOIN admin_records ar ON ar.admission_id = a.id;


-- ─────────────────────────────────────────────────────────────────────────────
-- 21. STATISTICS — top 10 diagnoses by frequency
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    description,
    icd10_cm_code,
    diagnosis_type,
    COUNT(*) AS frequency
FROM diagnoses
GROUP BY description, icd10_cm_code, diagnosis_type
ORDER BY frequency DESC
LIMIT 10;


-- ─────────────────────────────────────────────────────────────────────────────
-- 22. STATISTICS — insurance claim status distribution
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    COALESCE(insurance_claim_status, 'Not Recorded') AS claim_status,
    COUNT(*) AS total
FROM admin_records
GROUP BY insurance_claim_status
ORDER BY total DESC;


-- ─────────────────────────────────────────────────────────────────────────────
-- 23. ADMISSIONS THIS MONTH
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.name, p.mrn,
    a.admission_datetime,
    a.ward,
    a.mode_of_admission,
    a.discharge_type
FROM admissions a
JOIN patients p ON p.id = a.patient_id
WHERE DATE_TRUNC('month', a.admission_datetime) = DATE_TRUNC('month', CURRENT_DATE)
ORDER BY a.admission_datetime DESC;


-- ─────────────────────────────────────────────────────────────────────────────
-- 24. ACTIVE IN-PATIENTS — no discharge date yet
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.name, p.mrn, p.gender,
    a.admission_datetime,
    DATE_PART('day', NOW() - a.admission_datetime)::int AS days_admitted,
    a.ward, a.unit, a.bed_no,
    a.admitting_physician,
    a.reason_for_admission
FROM admissions a
JOIN patients p ON p.id = a.patient_id
WHERE a.discharge_datetime IS NULL
ORDER BY a.admission_datetime ASC;


-- ─────────────────────────────────────────────────────────────────────────────
-- 25. LONG STAY ADMISSIONS — LOS greater than 10 days
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.name, p.mrn,
    a.ward,
    a.admission_datetime,
    a.discharge_datetime,
    a.length_of_stay_days,
    a.discharge_type,
    (SELECT string_agg(description, '; ') FROM diagnoses WHERE admission_id = a.id) AS diagnoses
FROM admissions a
JOIN patients p ON p.id = a.patient_id
WHERE a.length_of_stay_days > 10
ORDER BY a.length_of_stay_days DESC;


-- ─────────────────────────────────────────────────────────────────────────────
-- 26. FOLLOW-UP APPOINTMENTS — upcoming (from JSONB)
--     followup_appointments is a JSONB array:
--     [{ "department": "...", "physician": "...", "datetime": "...", "purpose": "..." }]
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.name    AS patient_name,
    p.mrn,
    appt->>'department' AS department,
    appt->>'physician'  AS physician,
    appt->>'datetime'   AS appt_datetime,
    appt->>'purpose'    AS purpose
FROM discharge_statuses ds
JOIN admissions a ON a.id = ds.admission_id
JOIN patients   p ON p.id = a.patient_id
CROSS JOIN LATERAL jsonb_array_elements(ds.followup_appointments) AS appt
WHERE ds.followup_appointments IS NOT NULL
  AND jsonb_array_length(ds.followup_appointments) > 0
ORDER BY appt->>'datetime';


-- ─────────────────────────────────────────────────────────────────────────────
-- 27. SPECIALIST CONSULTATIONS — from clinical_courses JSONB
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.name     AS patient_name,
    p.mrn,
    consult->>'specialty'       AS specialty,
    consult->>'consultant_name' AS consultant,
    consult->>'date'            AS consult_date,
    consult->>'recommendation'  AS recommendation
FROM clinical_courses cc
JOIN admissions a ON a.id = cc.admission_id
JOIN patients   p ON p.id = a.patient_id
CROSS JOIN LATERAL jsonb_array_elements(cc.specialist_consultations) AS consult
WHERE cc.specialist_consultations IS NOT NULL
  AND jsonb_array_length(cc.specialist_consultations) > 0;


-- ─────────────────────────────────────────────────────────────────────────────
-- 28. SURGERIES PERFORMED — from clinical_courses JSONB
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.name  AS patient_name,
    p.mrn,
    surg->>'procedure_name'   AS procedure,
    surg->>'date'             AS surgery_date,
    surg->>'surgeon'          AS surgeon,
    surg->>'anaesthesia_type' AS anaesthesia
FROM clinical_courses cc
JOIN admissions a ON a.id = cc.admission_id
JOIN patients   p ON p.id = a.patient_id
CROSS JOIN LATERAL jsonb_array_elements(cc.surgeries) AS surg
WHERE cc.surgeries IS NOT NULL
  AND jsonb_array_length(cc.surgeries) > 0
ORDER BY surg->>'date' DESC;


-- ─────────────────────────────────────────────────────────────────────────────
-- 29. COMPLETENESS AUDIT — which admissions are missing key sections
-- ─────────────────────────────────────────────────────────────────────────────
SELECT
    p.name  AS patient_name,
    p.mrn,
    a.admission_datetime,
    CASE WHEN ch.id IS NULL     THEN '✗' ELSE '✓' END AS clinical_history,
    CASE WHEN cc.id IS NULL     THEN '✗' ELSE '✓' END AS clinical_course,
    CASE WHEN ds.id IS NULL     THEN '✗' ELSE '✓' END AS discharge_status,
    CASE WHEN ic.id IS NULL     THEN '✗' ELSE '✓' END AS infection_control,
    CASE WHEN qs.id IS NULL     THEN '✗' ELSE '✓' END AS quality_safety,
    CASE WHEN au.id IS NULL     THEN '✗' ELSE '✓' END AS authorisation,
    CASE WHEN ar.id IS NULL     THEN '✗' ELSE '✓' END AS admin_record,
    CASE WHEN ar.pdf_generated_at IS NULL THEN '✗' ELSE '✓' END AS pdf_generated,
    (SELECT COUNT(*) FROM diagnoses  WHERE admission_id = a.id)::int AS diagnosis_count,
    (SELECT COUNT(*) FROM medications WHERE admission_id = a.id AND is_allergy_record=false)::int AS med_count
FROM admissions a
JOIN patients p ON p.id = a.patient_id
LEFT JOIN clinical_histories ch ON ch.admission_id = a.id
LEFT JOIN clinical_courses   cc ON cc.admission_id = a.id
LEFT JOIN discharge_statuses ds ON ds.admission_id = a.id
LEFT JOIN infection_controls ic ON ic.admission_id = a.id
LEFT JOIN quality_safeties   qs ON qs.admission_id = a.id
LEFT JOIN authorisations     au ON au.admission_id = a.id
LEFT JOIN admin_records      ar ON ar.admission_id = a.id
ORDER BY a.admission_datetime DESC;


-- ─────────────────────────────────────────────────────────────────────────────
-- 30. CLEANUP — delete a specific patient and ALL related data (cascade)
--     Replace the UUID with the actual patient id.
--     FK ON DELETE CASCADE is NOT set, so do this in order:
-- ─────────────────────────────────────────────────────────────────────────────
/*
BEGIN;

  -- Get the admission IDs for this patient first
  -- DELETE FROM admin_records      WHERE admission_id IN (SELECT id FROM admissions WHERE patient_id = '<patient-uuid>');
  -- DELETE FROM authorisations     WHERE admission_id IN (SELECT id FROM admissions WHERE patient_id = '<patient-uuid>');
  -- DELETE FROM quality_safeties   WHERE admission_id IN (SELECT id FROM admissions WHERE patient_id = '<patient-uuid>');
  -- DELETE FROM infection_controls WHERE admission_id IN (SELECT id FROM admissions WHERE patient_id = '<patient-uuid>');
  -- DELETE FROM discharge_statuses WHERE admission_id IN (SELECT id FROM admissions WHERE patient_id = '<patient-uuid>');
  -- DELETE FROM clinical_courses   WHERE admission_id IN (SELECT id FROM admissions WHERE patient_id = '<patient-uuid>');
  -- DELETE FROM medications        WHERE admission_id IN (SELECT id FROM admissions WHERE patient_id = '<patient-uuid>');
  -- DELETE FROM imaging            WHERE admission_id IN (SELECT id FROM admissions WHERE patient_id = '<patient-uuid>');
  -- DELETE FROM microbiology       WHERE admission_id IN (SELECT id FROM admissions WHERE patient_id = '<patient-uuid>');
  -- DELETE FROM lab_results        WHERE admission_id IN (SELECT id FROM admissions WHERE patient_id = '<patient-uuid>');
  -- DELETE FROM vitals             WHERE admission_id IN (SELECT id FROM admissions WHERE patient_id = '<patient-uuid>');
  -- DELETE FROM clinical_histories WHERE admission_id IN (SELECT id FROM admissions WHERE patient_id = '<patient-uuid>');
  -- DELETE FROM diagnoses          WHERE admission_id IN (SELECT id FROM admissions WHERE patient_id = '<patient-uuid>');
  -- DELETE FROM admissions         WHERE patient_id = '<patient-uuid>';
  -- DELETE FROM patients           WHERE id = '<patient-uuid>';

COMMIT;
*/

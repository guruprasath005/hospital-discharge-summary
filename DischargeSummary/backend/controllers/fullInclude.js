'use strict';

const {
  Patient, Diagnosis, ClinicalHistory, Vitals, LabResult,
  Microbiology, Imaging, ClinicalCourse, Medication,
  DischargeStatus, InfectionControl, QualitySafety,
  Authorisation, AdminRecord,
} = require('../models');

const FULL_INCLUDE = [
  { model: Patient,          as: 'patient' },
  { model: Diagnosis,        as: 'diagnoses',      order: [['sort_order', 'ASC']] },
  { model: ClinicalHistory,  as: 'clinical_history' },
  { model: Vitals,           as: 'vitals' },
  { model: LabResult,        as: 'lab_results',    order: [['sort_order', 'ASC']] },
  { model: Microbiology,     as: 'microbiology' },
  { model: Imaging,          as: 'imaging' },
  { model: ClinicalCourse,   as: 'clinical_course' },
  { model: Medication,       as: 'medications',    order: [['sort_order', 'ASC']] },
  { model: DischargeStatus,  as: 'discharge_status' },
  { model: InfectionControl, as: 'infection_control' },
  { model: QualitySafety,    as: 'quality_safety' },
  { model: Authorisation,    as: 'authorisation' },
  { model: AdminRecord,      as: 'admin_record' },
];

module.exports = FULL_INCLUDE;

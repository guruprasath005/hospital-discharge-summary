'use strict';

const router       = require('express').Router({ mergeParams: true });
const asyncHandler = require('../middleware/asyncHandler');

const { Admission, Patient, Diagnosis, ClinicalHistory, Vitals, LabResult,
  Microbiology, Imaging, ClinicalCourse, Medication, DischargeStatus } = require('../models');
const { generateAllNarratives } = require('../services/ollamaService');

const INCLUDE = [
  { model: Patient,         as: 'patient' },
  { model: Diagnosis,       as: 'diagnoses' },
  { model: ClinicalHistory, as: 'clinical_history' },
  { model: Vitals,          as: 'vitals' },
  { model: LabResult,       as: 'lab_results' },
  { model: ClinicalCourse,  as: 'clinical_course' },
  { model: Medication,      as: 'medications' },
  { model: DischargeStatus, as: 'discharge_status' },
];

// POST /api/admissions/:admissionId/generate-narratives
// Returns JSON — used by React to preview AI text before PDF
router.post('/', asyncHandler(async (req, res) => {
  const admission = await Admission.findByPk(req.params.admissionId, { include: INCLUDE });
  if (!admission) return res.status(404).json({ error: 'Admission not found' });

  const narratives = await generateAllNarratives(admission.toJSON());
  res.json(narratives);
}));

module.exports = router;

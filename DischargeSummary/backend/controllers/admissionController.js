'use strict';

const { Admission, Patient } = require('../models');
const FULL_INCLUDE = require('./fullInclude');

// GET /api/admissions  (list for a patient via ?patientId=)
exports.getAll = async (req, res) => {
  const where = req.query.patientId ? { patient_id: req.query.patientId } : {};
  const admissions = await Admission.findAll({
    where,
    include: [{ model: Patient, as: 'patient' }],
    order: [['admission_datetime', 'DESC']],
  });
  res.json(admissions);
};

// GET /api/admissions/:id  (full record — all sections)
exports.getOne = async (req, res) => {
  const admission = await Admission.findByPk(req.params.id, { include: FULL_INCLUDE });
  if (!admission) return res.status(404).json({ error: 'Admission not found' });
  res.json(admission);
};

// POST /api/admissions
exports.create = async (req, res) => {
  const admission = await Admission.create(req.body);
  res.status(201).json(admission);
};

// PUT /api/admissions/:id
exports.update = async (req, res) => {
  const admission = await Admission.findByPk(req.params.id);
  if (!admission) return res.status(404).json({ error: 'Admission not found' });
  await admission.update(req.body);
  res.json(admission);
};

// DELETE /api/admissions/:id
exports.remove = async (req, res) => {
  const admission = await Admission.findByPk(req.params.id);
  if (!admission) return res.status(404).json({ error: 'Admission not found' });
  await admission.destroy();
  res.status(204).send();
};

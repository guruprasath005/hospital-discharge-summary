'use strict';

const { Patient, Admission } = require('../models');
const { Op } = require('sequelize');

// GET /api/patients
exports.getAll = async (req, res) => {
  const { search } = req.query;
  const where = search
    ? { [Op.or]: [{ name: { [Op.iLike]: `%${search}%` } }, { mrn: { [Op.iLike]: `%${search}%` } }] }
    : {};
  const patients = await Patient.findAll({ where, order: [['created_at', 'DESC']] });
  res.json(patients);
};

// GET /api/patients/:id
exports.getOne = async (req, res) => {
  const patient = await Patient.findByPk(req.params.id, {
    include: [{ model: Admission, as: 'admissions', order: [['admission_datetime', 'DESC']] }],
  });
  if (!patient) return res.status(404).json({ error: 'Patient not found' });
  res.json(patient);
};

// POST /api/patients
exports.create = async (req, res) => {
  const patient = await Patient.create(req.body);
  res.status(201).json(patient);
};

// PUT /api/patients/:id
exports.update = async (req, res) => {
  const patient = await Patient.findByPk(req.params.id);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });
  await patient.update(req.body);
  res.json(patient);
};

// DELETE /api/patients/:id
exports.remove = async (req, res) => {
  const patient = await Patient.findByPk(req.params.id);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });
  await patient.destroy();
  res.status(204).send();
};

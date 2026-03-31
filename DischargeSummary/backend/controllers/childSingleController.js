'use strict';

const { Admission } = require('../models');

// Factory — creates CRUD controller for child tables that have exactly ONE row per admission
// (clinical_history, clinical_course, discharge_status, infection_control,
//  quality_safety, authorisation, admin_record)
const createSingleController = (Model) => ({

  // GET /api/admissions/:admissionId/<resource>
  get: async (req, res) => {
    const row = await Model.findOne({ where: { admission_id: req.params.admissionId } });
    if (!row) return res.status(404).json({ error: 'Record not found' });
    res.json(row);
  },

  // POST /api/admissions/:admissionId/<resource>  (create)
  create: async (req, res) => {
    const admission = await Admission.findByPk(req.params.admissionId);
    if (!admission) return res.status(404).json({ error: 'Admission not found' });
    const existing = await Model.findOne({ where: { admission_id: req.params.admissionId } });
    if (existing) return res.status(409).json({ error: 'Record already exists — use PUT to update' });
    const row = await Model.create({ ...req.body, admission_id: req.params.admissionId });
    res.status(201).json(row);
  },

  // PUT /api/admissions/:admissionId/<resource>  (upsert)
  upsert: async (req, res) => {
    const admission = await Admission.findByPk(req.params.admissionId);
    if (!admission) return res.status(404).json({ error: 'Admission not found' });
    const [row, created] = await Model.upsert(
      { ...req.body, admission_id: req.params.admissionId },
      { returning: true }
    );
    res.status(created ? 201 : 200).json(row);
  },

  // DELETE /api/admissions/:admissionId/<resource>
  remove: async (req, res) => {
    const row = await Model.findOne({ where: { admission_id: req.params.admissionId } });
    if (!row) return res.status(404).json({ error: 'Record not found' });
    await row.destroy();
    res.status(204).send();
  },
});

module.exports = createSingleController;

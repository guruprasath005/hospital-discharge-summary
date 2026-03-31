'use strict';

const { Admission, sequelize } = require('../models');

// Factory — creates CRUD controller for child tables that have many rows per admission
// (diagnoses, vitals, lab_results, microbiology, imaging, medications)
const createListController = (Model, orderBy = [['created_at', 'ASC']]) => ({

  // GET /api/admissions/:admissionId/<resource>
  getAll: async (req, res) => {
    const rows = await Model.findAll({
      where: { admission_id: req.params.admissionId },
      order: orderBy,
    });
    res.json(rows);
  },

  // GET /api/admissions/:admissionId/<resource>/:id
  getOne: async (req, res) => {
    const row = await Model.findOne({
      where: { id: req.params.id, admission_id: req.params.admissionId },
    });
    if (!row) return res.status(404).json({ error: 'Record not found' });
    res.json(row);
  },

  // POST /api/admissions/:admissionId/<resource>
  create: async (req, res) => {
    const admission = await Admission.findByPk(req.params.admissionId);
    if (!admission) return res.status(404).json({ error: 'Admission not found' });
    const row = await Model.create({ ...req.body, admission_id: req.params.admissionId });
    res.status(201).json(row);
  },

  // PUT /api/admissions/:admissionId/<resource>/:id
  update: async (req, res) => {
    const row = await Model.findOne({
      where: { id: req.params.id, admission_id: req.params.admissionId },
    });
    if (!row) return res.status(404).json({ error: 'Record not found' });
    await row.update(req.body);
    res.json(row);
  },

  // DELETE /api/admissions/:admissionId/<resource>/:id
  remove: async (req, res) => {
    const row = await Model.findOne({
      where: { id: req.params.id, admission_id: req.params.admissionId },
    });
    if (!row) return res.status(404).json({ error: 'Record not found' });
    await row.destroy();
    res.status(204).send();
  },

  // POST /api/admissions/:admissionId/<resource>/bulk
  // Replaces all rows for the admission in one shot (used by the React form on save)
  bulkReplace: async (req, res) => {
    const admission = await Admission.findByPk(req.params.admissionId);
    if (!admission) return res.status(404).json({ error: 'Admission not found' });
    const items = Array.isArray(req.body) ? req.body : req.body.items;
    if (!Array.isArray(items)) return res.status(422).json({ error: 'Expected an array' });
    const rows = await sequelize.transaction(async (t) => {
      await Model.destroy({ where: { admission_id: req.params.admissionId }, transaction: t });
      return Model.bulkCreate(
        items.map((item) => ({ ...item, admission_id: req.params.admissionId })),
        { transaction: t }
      );
    });
    res.status(201).json(rows);
  },
});

module.exports = createListController;

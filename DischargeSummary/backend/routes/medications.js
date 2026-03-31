'use strict';

const router = require('express').Router({ mergeParams: true });
const { body } = require('express-validator');
const { Medication } = require('../models');
const createListController = require('../controllers/childListController');
const asyncHandler = require('../middleware/asyncHandler');
const validate = require('../middleware/validate');

const ctrl = createListController(Medication, [['sort_order', 'ASC']]);

/** Allergy rows share the medications table; drug_name is NOT NULL — mirror allergen when omitted. */
function normalizeMedicationBulkBody(req, res, next) {
  const items = Array.isArray(req.body) ? req.body : req.body?.items;
  if (!Array.isArray(items)) return next();
  const normalized = items.map((item) => {
    if (!item || typeof item !== 'object') return item;
    const isAlg = item.is_allergy_record === true || item.is_allergy_record === 'true';
    const allergen = item.allergen != null ? String(item.allergen).trim() : '';
    const hasDrug = item.drug_name != null && String(item.drug_name).trim() !== '';
    if (isAlg && allergen && !hasDrug) return { ...item, drug_name: allergen };
    return item;
  });
  if (Array.isArray(req.body)) req.body = normalized;
  else req.body = { ...req.body, items: normalized };
  next();
}

function normalizeMedicationCreateBody(req, res, next) {
  const b = req.body;
  if (!b || typeof b !== 'object') return next();
  const isAlg = b.is_allergy_record === true || b.is_allergy_record === 'true';
  const allergen = b.allergen != null ? String(b.allergen).trim() : '';
  const hasDrug = b.drug_name != null && String(b.drug_name).trim() !== '';
  if (isAlg && allergen && !hasDrug) req.body = { ...b, drug_name: allergen };
  next();
}

const rules = [
  body('drug_name').custom((value, { req }) => {
    const b = req.body || {};
    const isAlg = b.is_allergy_record === true || b.is_allergy_record === 'true';
    if (isAlg && b.allergen != null && String(b.allergen).trim() !== '') return true;
    if (value != null && String(value).trim() !== '') return true;
    throw new Error('drug_name is required (or allergen for allergy records)');
  }),
];

router.get('/', asyncHandler(ctrl.getAll));
router.get('/:id', asyncHandler(ctrl.getOne));
router.post('/', normalizeMedicationCreateBody, rules, validate, asyncHandler(ctrl.create));
router.post('/bulk', normalizeMedicationBulkBody, asyncHandler(ctrl.bulkReplace));
router.put('/:id', asyncHandler(ctrl.update));
router.delete('/:id', asyncHandler(ctrl.remove));

module.exports = router;

'use strict';

const router = require('express').Router({ mergeParams: true });
const { body } = require('express-validator');
const { Diagnosis } = require('../models');
const createListController = require('../controllers/childListController');
const asyncHandler = require('../middleware/asyncHandler');
const validate = require('../middleware/validate');

const ctrl = createListController(Diagnosis, [['sort_order', 'ASC']]);

const rules = [
  body('description').notEmpty().withMessage('Diagnosis description required'),
  body('diagnosis_type')
    .isIn(['Primary', 'Comorbidity', 'Complication', 'Procedure-Primary', 'Procedure-Secondary'])
    .withMessage('Invalid diagnosis type'),
];

router.get('/', asyncHandler(ctrl.getAll));
router.get('/:id', asyncHandler(ctrl.getOne));
router.post('/', rules, validate, asyncHandler(ctrl.create));
router.post('/bulk', asyncHandler(ctrl.bulkReplace));
router.put('/:id', asyncHandler(ctrl.update));
router.delete('/:id', asyncHandler(ctrl.remove));

module.exports = router;

'use strict';

const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/admissionController');
const asyncHandler = require('../middleware/asyncHandler');
const validate = require('../middleware/validate');

const admissionRules = [
  body('patient_id').isUUID().withMessage('Valid patient_id UUID required'),
  body('admission_datetime').notEmpty().withMessage('Admission datetime required'),
  body('mode_of_admission')
    .isIn(['Emergency', 'Elective', 'Transfer', 'OPD Referral'])
    .withMessage('Invalid mode of admission'),
];

router.get('/', asyncHandler(ctrl.getAll));
router.get('/:id', asyncHandler(ctrl.getOne));
router.post('/', admissionRules, validate, asyncHandler(ctrl.create));
router.put('/:id', admissionRules, validate, asyncHandler(ctrl.update));
router.delete('/:id', asyncHandler(ctrl.remove));

module.exports = router;

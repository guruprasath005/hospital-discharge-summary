'use strict';

const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/patientController');
const asyncHandler = require('../middleware/asyncHandler');
const validate = require('../middleware/validate');

const patientRules = [
  body('name').notEmpty().withMessage('Name is required'),
  body('date_of_birth').isDate().withMessage('Valid date of birth required'),
  body('gender').isIn(['Male', 'Female', 'Other']).withMessage('Invalid gender'),
  body('mrn').notEmpty().withMessage('MRN is required'),
];

router.get('/', asyncHandler(ctrl.getAll));
router.get('/:id', asyncHandler(ctrl.getOne));
router.post('/', patientRules, validate, asyncHandler(ctrl.create));
router.put('/:id', patientRules, validate, asyncHandler(ctrl.update));
router.delete('/:id', asyncHandler(ctrl.remove));

module.exports = router;

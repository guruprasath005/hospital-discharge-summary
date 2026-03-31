'use strict';

const router = require('express').Router({ mergeParams: true });
const { body } = require('express-validator');
const { Vitals } = require('../models');
const createListController = require('../controllers/childListController');
const asyncHandler = require('../middleware/asyncHandler');
const validate = require('../middleware/validate');

const ctrl = createListController(Vitals, [['recorded_at', 'ASC']]);

const rules = [
  body('recorded_at')
    .isIn(['Admission', 'Discharge'])
    .withMessage('recorded_at must be Admission or Discharge'),
];

router.get('/', asyncHandler(ctrl.getAll));
router.get('/:id', asyncHandler(ctrl.getOne));
router.post('/', rules, validate, asyncHandler(ctrl.create));
router.put('/:id', asyncHandler(ctrl.update));
router.delete('/:id', asyncHandler(ctrl.remove));

module.exports = router;

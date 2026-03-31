'use strict';

const router = require('express').Router({ mergeParams: true });
const { body } = require('express-validator');
const { LabResult } = require('../models');
const createListController = require('../controllers/childListController');
const asyncHandler = require('../middleware/asyncHandler');
const validate = require('../middleware/validate');

const ctrl = createListController(LabResult, [['sort_order', 'ASC']]);

const rules = [
  body('test_name').notEmpty().withMessage('test_name is required'),
  body('test_panel').notEmpty().withMessage('test_panel is required'),
];

router.get('/', asyncHandler(ctrl.getAll));
router.get('/:id', asyncHandler(ctrl.getOne));
router.post('/', rules, validate, asyncHandler(ctrl.create));
router.post('/bulk', asyncHandler(ctrl.bulkReplace));
router.put('/:id', asyncHandler(ctrl.update));
router.delete('/:id', asyncHandler(ctrl.remove));

module.exports = router;

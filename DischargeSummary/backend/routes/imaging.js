'use strict';

const router = require('express').Router({ mergeParams: true });
const { body } = require('express-validator');
const { Imaging } = require('../models');
const createListController = require('../controllers/childListController');
const asyncHandler = require('../middleware/asyncHandler');
const validate = require('../middleware/validate');

const ctrl = createListController(Imaging, [['study_date', 'ASC']]);

const rules = [
  body('study_type')
    .isIn(['X-Ray','CT','MRI','USG','ECG','Echo','Stress Test','Endoscopy','Bronchoscopy','Biopsy','Histopathology','Other'])
    .withMessage('Invalid study_type'),
];

router.get('/', asyncHandler(ctrl.getAll));
router.get('/:id', asyncHandler(ctrl.getOne));
router.post('/', rules, validate, asyncHandler(ctrl.create));
router.post('/bulk', asyncHandler(ctrl.bulkReplace));
router.put('/:id', asyncHandler(ctrl.update));
router.delete('/:id', asyncHandler(ctrl.remove));

module.exports = router;

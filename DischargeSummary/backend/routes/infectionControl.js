'use strict';

const router = require('express').Router({ mergeParams: true });
const { InfectionControl } = require('../models');
const createSingleController = require('../controllers/childSingleController');
const asyncHandler = require('../middleware/asyncHandler');

const ctrl = createSingleController(InfectionControl);

router.get('/', asyncHandler(ctrl.get));
router.post('/', asyncHandler(ctrl.create));
router.put('/', asyncHandler(ctrl.upsert));
router.delete('/', asyncHandler(ctrl.remove));

module.exports = router;

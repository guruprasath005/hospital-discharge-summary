'use strict';

const router = require('express').Router({ mergeParams: true });
const { Authorisation } = require('../models');
const createSingleController = require('../controllers/childSingleController');
const asyncHandler = require('../middleware/asyncHandler');

const ctrl = createSingleController(Authorisation);

router.get('/', asyncHandler(ctrl.get));
router.post('/', asyncHandler(ctrl.create));
router.put('/', asyncHandler(ctrl.upsert));
router.delete('/', asyncHandler(ctrl.remove));

module.exports = router;

'use strict';

const router = require('express').Router({ mergeParams: true });
const { Microbiology } = require('../models');
const createListController = require('../controllers/childListController');
const asyncHandler = require('../middleware/asyncHandler');

const ctrl = createListController(Microbiology);

router.get('/', asyncHandler(ctrl.getAll));
router.get('/:id', asyncHandler(ctrl.getOne));
router.post('/', asyncHandler(ctrl.create));
router.post('/bulk', asyncHandler(ctrl.bulkReplace));
router.put('/:id', asyncHandler(ctrl.update));
router.delete('/:id', asyncHandler(ctrl.remove));

module.exports = router;

'use strict';

const router       = require('express').Router({ mergeParams: true });
const asyncHandler = require('../middleware/asyncHandler');
const { getAdmissionFull } = require('../controllers/pdfController');

// GET /api/admissions/:admissionId/pdf
router.get('/', asyncHandler(getAdmissionFull));

module.exports = router;

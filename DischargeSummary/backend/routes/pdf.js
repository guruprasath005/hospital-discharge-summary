'use strict';

const router       = require('express').Router({ mergeParams: true });
const asyncHandler = require('../middleware/asyncHandler');
const { getAdmissionFull, generateWithNarratives } = require('../controllers/pdfController');

// GET  /api/admissions/:admissionId/pdf          — generate narratives via Ollama then PDF
router.get('/',  asyncHandler(getAdmissionFull));
// POST /api/admissions/:admissionId/pdf          — PDF from user-supplied narratives
router.post('/', asyncHandler(generateWithNarratives));

module.exports = router;

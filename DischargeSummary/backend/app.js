'use strict';

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const patientRoutes = require('./routes/patients');
const admissionRoutes = require('./routes/admissions');
const diagnosisRoutes = require('./routes/diagnoses');
const clinicalHistoryRoutes = require('./routes/clinicalHistory');
const vitalsRoutes = require('./routes/vitals');
const labResultRoutes = require('./routes/labResults');
const microbiologyRoutes = require('./routes/microbiology');
const imagingRoutes = require('./routes/imaging');
const clinicalCourseRoutes = require('./routes/clinicalCourse');
const medicationRoutes = require('./routes/medications');
const dischargeStatusRoutes = require('./routes/dischargeStatus');
const infectionControlRoutes = require('./routes/infectionControl');
const qualitySafetyRoutes = require('./routes/qualitySafety');
const authorisationRoutes = require('./routes/authorisation');
const adminRecordRoutes = require('./routes/adminRecord');
const pdfRoutes         = require('./routes/pdf');
const ollamaRoutes      = require('./routes/ollama');

const app = express();

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Routes
app.use('/api/patients', patientRoutes);
app.use('/api/admissions', admissionRoutes);
app.use('/api/admissions/:admissionId/diagnoses', diagnosisRoutes);
app.use('/api/admissions/:admissionId/clinical-history', clinicalHistoryRoutes);
app.use('/api/admissions/:admissionId/vitals', vitalsRoutes);
app.use('/api/admissions/:admissionId/lab-results', labResultRoutes);
app.use('/api/admissions/:admissionId/microbiology', microbiologyRoutes);
app.use('/api/admissions/:admissionId/imaging', imagingRoutes);
app.use('/api/admissions/:admissionId/clinical-course', clinicalCourseRoutes);
app.use('/api/admissions/:admissionId/medications', medicationRoutes);
app.use('/api/admissions/:admissionId/discharge-status', dischargeStatusRoutes);
app.use('/api/admissions/:admissionId/infection-control', infectionControlRoutes);
app.use('/api/admissions/:admissionId/quality-safety', qualitySafetyRoutes);
app.use('/api/admissions/:admissionId/authorisation', authorisationRoutes);
app.use('/api/admissions/:admissionId/admin-record', adminRecordRoutes);
app.use('/api/admissions/:admissionId/pdf', pdfRoutes);
app.use('/api/admissions/:admissionId/generate-narratives', ollamaRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
  });
});

module.exports = app;

'use strict';

const { Admission, AdminRecord } = require('../models');
const { generateAllNarratives } = require('../services/ollamaService');
const { generatePDF }           = require('../services/pdfService');
const FULL_INCLUDE              = require('./fullInclude');

// POST /api/admissions/:admissionId/pdf
// Body: { narratives: { hospitalCourse, dischargeCondition, followupInstructions }, pdfFormat }
// Used by the Preview page so user-edited narratives are rendered instead of re-generating
exports.generateWithNarratives = async (req, res) => {
  const admission = await Admission.findByPk(req.params.admissionId, { include: FULL_INCLUDE });
  if (!admission) return res.status(404).json({ error: 'Admission not found' });

  const data = admission.toJSON();
  const { narratives, pdfFormat: bodyFormat } = req.body;
  if (!narratives || !narratives.hospitalCourse) {
    return res.status(422).json({ error: 'narratives.hospitalCourse is required' });
  }

  const allowed = new Set(['DS2025', 'HIB_FORMAT_04']);
  const pdfFormat = allowed.has(bodyFormat) ? bodyFormat : 'DS2025';
  data.summary_format = pdfFormat;

  const pdfBuffer = await generatePDF(data, narratives, { pdfFormat });

  if (data.admin_record) {
    await AdminRecord.update(
      { pdf_generated_at: new Date() },
      { where: { admission_id: data.id } }
    );
  }

  const fmtTag  = pdfFormat === 'HIB_FORMAT_04' ? 'HIB04' : 'DS2025';
  const filename = `DischargeSummary_${fmtTag}_${data.patient?.mrn || data.id}_${new Date().toISOString().slice(0, 10)}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(pdfBuffer);
};

exports.getAdmissionFull = async (req, res) => {
  const admission = await Admission.findByPk(req.params.admissionId, { include: FULL_INCLUDE });
  if (!admission) return res.status(404).json({ error: 'Admission not found' });

  const data = admission.toJSON();

  const qFmt = req.query.pdfFormat || req.query.format;
  const requested = Array.isArray(qFmt) ? qFmt[0] : qFmt;
  const allowed = new Set(['DS2025', 'HIB_FORMAT_04']);
  const fromDb = data.summary_format || data.summaryFormat;
  const pdfFormat = requested && allowed.has(String(requested))
    ? String(requested)
    : (fromDb && allowed.has(String(fromDb)) ? String(fromDb) : 'DS2025');

  data.summary_format = pdfFormat;

  console.log(`[PDF] admission=${data.id} pdfFormat=${pdfFormat} (query pdfFormat=${requested})`);

  // 1 — Generate Ollama narratives
  console.log(`[PDF] Generating Ollama narratives for admission ${data.id}…`);
  const narratives = await generateAllNarratives(data);
  console.log('[PDF] Narratives ready.');

  // 2 — Render PDF
  console.log('[PDF] Rendering PDF…');
  const pdfBuffer = await generatePDF(data, narratives, { pdfFormat });
  console.log('[PDF] Done.');

  // 3 — Update admin_record with pdf generated timestamp
  if (data.admin_record) {
    await AdminRecord.update(
      { pdf_generated_at: new Date() },
      { where: { admission_id: data.id } }
    );
  }

  // 4 — Stream PDF to client
  const fmtTag = pdfFormat === 'HIB_FORMAT_04' ? 'HIB04' : 'DS2025';
  const filename = `DischargeSummary_${fmtTag}_${data.patient?.mrn || data.id}_${new Date().toISOString().slice(0, 10)}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(pdfBuffer);
};

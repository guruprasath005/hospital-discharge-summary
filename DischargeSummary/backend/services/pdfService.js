'use strict';

const puppeteer = require('puppeteer');
const buildDetailed = require('../templates/dischargeSummary.html.js');
const buildHibCompact = require('../templates/dischargeSummaryHib04Compact.html.js');

exports.generatePDF = async (admissionData, narratives, options = {}) => {
  const fmt =
    options.pdfFormat ||
    admissionData.summary_format ||
    admissionData.summaryFormat ||
    'DS2025';

  const html =
    fmt === 'HIB_FORMAT_04'
      ? buildHibCompact(admissionData, narratives)
      : buildDetailed(admissionData, narratives, options);

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });

    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' },
    });

    return pdf;
  } finally {
    await browser.close();
  }
};

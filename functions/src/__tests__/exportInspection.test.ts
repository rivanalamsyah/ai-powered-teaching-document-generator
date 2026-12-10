import { describe, expect, it } from 'vitest';
import PizZip from 'pizzip';
import ExcelJS from 'exceljs';
import pdfParse from 'pdf-parse';
import type { NormalizedDocumentModel } from '@edudoc/shared';
import { renderDocxBuffer } from '../exporters/docxRenderer.js';
import { renderPdfBuffer } from '../exporters/pdfRenderer.js';
import { renderXlsxBuffer } from '../exporters/xlsxRenderer.js';
import { renderPptxBuffer } from '../exporters/pptxRenderer.js';

const testModel: NormalizedDocumentModel = {
  title: 'Modul Ajar Matematika — Sistem Persamaan Linear',
  subtitle: 'AI Modul Ajar Generator • Matematika (Kelas 10)',
  moduleType: 'modul-ajar',
  requiresCover: true,
  identity: {
    institutionName: 'SMA Negeri 1 Bandung',
    authorName: 'Rina Kartika, S.Pd.',
    educationLevel: 'sma',
    subject: 'Matematika',
    gradeLevel: 'Kelas 10 (Fase E)',
    curriculum: 'kurikulum_merdeka',
    academicYear: '2026/2027',
    semester: 'Ganjil',
    topic: 'SPLTV Kontekstual',
    timeAllocation: '2 x 45 menit',
  },
  summary: 'Modul ajar berbasis masalah untuk pembelajaran SPLTV di kelas 10.',
  sections: [
    {
      id: 'tujuan',
      heading: 'A. Tujuan Pembelajaran',
      level: 2,
      numberedList: [
        'Memodelkan masalah kontekstual ke dalam SPLTV.',
        'Menyelesaikan SPLTV dengan metode eliminasi dan substitusi.',
      ],
    },
    {
      id: 'penilaian',
      heading: 'B. Bobot Penilaian & Skor',
      level: 2,
      table: {
        headers: ['Aspek', 'Bobot', 'Skor Maksimal'],
        rows: [
          ['Pemodelan', '40', '40'],
          ['Perhitungan', '35', '35'],
          ['Interpretasi', '25', '25'],
        ],
      },
    },
  ],
  footerNote: 'EduDoc AI • SMA Negeri 1 Bandung',
  generatedAt: new Date().toISOString(),
};

describe('Deep Export Structure & Content Inspection Tests', () => {
  it('inspects DOCX internal XML for A4 page size, headings, Indonesian text, and table structure', async () => {
    const buffer = await renderDocxBuffer(testModel);
    const zip = new PizZip(buffer);
    const docXml = zip.file('word/document.xml')?.asText() ?? '';

    expect(docXml).toContain('w:pgSz');
    expect(docXml).toContain('w:w="11906"'); // A4 width in twips
    expect(docXml).toContain('w:h="16838"'); // A4 height in twips
    expect(docXml).toContain('SMA NEGERI 1 BANDUNG');
    expect(docXml).toContain('A. Tujuan Pembelajaran');
    expect(docXml).toContain('w:cantSplit');
    expect(docXml).toContain('w:keepNext');
  });

  it('parses generated PDF text and verifies content, identity, and multi-page structure', async () => {
    const buffer = await renderPdfBuffer(testModel);
    const parsed = await pdfParse(buffer);

    expect(parsed.numpages).toBeGreaterThanOrEqual(2); // Cover + body
    expect(parsed.text).toContain('SMA NEGERI 1 BANDUNG');
    expect(parsed.text).toContain('Modul Ajar Matematika');
    expect(parsed.text).toContain('A. Tujuan Pembelajaran');
    expect(parsed.text).toContain('Pemodelan');
  });

  it('reloads generated XLSX workbook and verifies sheets, numeric cells, and SUM formula', async () => {
    const buffer = await renderXlsxBuffer(testModel);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);

    expect(wb.worksheets.length).toBeGreaterThanOrEqual(3);
    const tableSheet = wb.worksheets[1]!;
    // Row 5 should be TOTAL with SUM formula on columns B and C
    const totalRow = tableSheet.getRow(5);
    expect(totalRow.getCell(1).value).toBe('TOTAL');
    const colB = totalRow.getCell(2).value as { formula?: string };
    expect(colB?.formula).toBe('SUM(B2:B4)');
  });

  it('unzips generated PPTX archive and verifies slide XMLs & content', async () => {
    const buffer = await renderPptxBuffer(testModel);
    const zip = new PizZip(buffer);
    const slide1 = zip.file('ppt/slides/slide1.xml')?.asText() ?? '';
    const slide3 = zip.file('ppt/slides/slide3.xml')?.asText() ?? '';

    expect(slide1).toContain('SMA NEGERI 1 BANDUNG');
    expect(slide1).toContain('Modul Ajar Matematika');
    expect(slide3).toContain('A. Tujuan Pembelajaran');
  });
});

import { describe, expect, it } from 'vitest';
import { GENERATOR_MODULE_IDS, type NormalizedDocumentModel } from '@edudoc/shared';
import { buildModulePrompt } from '../ai/prompts/modulePrompts.js';
import { renderDocxBuffer } from '../exporters/docxRenderer.js';
import { renderPdfBuffer } from '../exporters/pdfRenderer.js';
import { renderXlsxBuffer } from '../exporters/xlsxRenderer.js';
import { renderPptxBuffer } from '../exporters/pptxRenderer.js';

const sampleModel: NormalizedDocumentModel = {
  title: 'Modul Ajar Matematika — SPLTV',
  subtitle: 'AI Modul Ajar Generator • Matematika (Kelas 10)',
  moduleType: 'modul-ajar',
  requiresCover: true,
  identity: {
    institutionName: 'SMAN 1 Bandung',
    authorName: 'Rina Kartika, S.Pd.',
    educationLevel: 'sma',
    subject: 'Matematika',
    gradeLevel: 'Kelas 10',
    curriculum: 'kurikulum_merdeka',
    academicYear: '2026/2027',
    semester: 'Ganjil',
    topic: 'SPLTV',
    timeAllocation: '2 x 45 menit',
  },
  summary: 'Modul ajar berbasis PBL untuk pembelajaran SPLTV.',
  sections: [
    {
      id: 'tujuan',
      heading: 'Tujuan Pembelajaran',
      level: 2,
      numberedList: ['Menyusun model matematika SPLTV', 'Menyelesaikan SPLTV dengan eliminasi-substitusi'],
    },
    {
      id: 'kegiatan',
      heading: 'Kegiatan Pembelajaran',
      level: 2,
      table: {
        headers: ['Tahap', 'Aktivitas'],
        rows: [
          ['Pendahuluan', 'Salam, doa, apersepsi'],
          ['Inti', 'Diskusi kelompok menyelesaikan studi kasus'],
          ['Penutup', 'Refleksi dan asesmen formatif'],
        ],
      },
    },
  ],
  footerNote: 'EduDoc AI Test Document',
  generatedAt: new Date().toISOString(),
};

describe('Backend Prompts & Multi-Format Export Engine', () => {
  it('builds tailored prompt and JSON schema contract for all 15 generator modules', () => {
    for (const moduleType of GENERATOR_MODULE_IDS) {
      const { systemInstruction, prompt } = buildModulePrompt({
        moduleType,
        payload: { topic: 'Ekosistem', subject: 'Biologi', language: 'id' },
      });
      expect(systemInstruction).toContain('JSON');
      expect(prompt).toContain(moduleType);
    }
  });

  it('renders a valid DOCX binary buffer (PK zip header)', async () => {
    const buf = await renderDocxBuffer(sampleModel);
    expect(buf.length).toBeGreaterThan(2000);
    expect(buf.subarray(0, 2).toString('utf8')).toBe('PK');
  });

  it('renders a valid PDF binary buffer (%PDF header)', async () => {
    const buf = await renderPdfBuffer(sampleModel);
    expect(buf.length).toBeGreaterThan(1000);
    expect(buf.subarray(0, 4).toString('utf8')).toBe('%PDF');
  });

  it('renders a valid XLSX binary buffer (PK zip header)', async () => {
    const buf = await renderXlsxBuffer(sampleModel);
    expect(buf.length).toBeGreaterThan(2000);
    expect(buf.subarray(0, 2).toString('utf8')).toBe('PK');
  });

  it('renders a valid PPTX binary buffer (PK zip header)', async () => {
    const buf = await renderPptxBuffer(sampleModel);
    expect(buf.length).toBeGreaterThan(2000);
    expect(buf.subarray(0, 2).toString('utf8')).toBe('PK');
  });
});

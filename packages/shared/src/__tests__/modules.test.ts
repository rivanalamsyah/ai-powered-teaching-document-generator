import { describe, expect, it } from 'vitest';
import {
  GENERATOR_MODULE_IDS,
  MODULE_INPUT_SCHEMAS,
  MODULE_OUTPUT_SCHEMAS,
  MODULE_REGISTRY,
  normalizeModuleOutput,
  renderNormalizedModelToHtml,
  type DocumentIdentityBlock,
} from '../index.js';

const baseIdentity = {
  institutionName: 'SMA Negeri 1 Bandung',
  authorName: 'Rina Kartika, S.Pd.',
  educationLevel: 'sma' as const,
  subject: 'Matematika',
  gradeLevel: 'Kelas 10 (Fase E)',
  curriculum: 'kurikulum_merdeka' as const,
  academicYear: '2026/2027',
  semester: 'Ganjil' as const,
  topic: 'Sistem Persamaan Linear Tiga Variabel',
  timeAllocation: '2 x 45 menit',
  language: 'id' as const,
};

describe('EduDoc AI Shared Registry & Schemas', () => {
  it('registers all 20 product modules with unique IDs', () => {
    expect(MODULE_REGISTRY.length).toBe(20);
    const ids = new Set(MODULE_REGISTRY.map((m) => m.id));
    expect(ids.size).toBe(20);
  });

  it('has dedicated input and output Zod schemas for all 15 generators', () => {
    expect(GENERATOR_MODULE_IDS.length).toBe(15);
    for (const id of GENERATOR_MODULE_IDS) {
      expect(MODULE_INPUT_SCHEMAS[id]).toBeDefined();
      expect(MODULE_OUTPUT_SCHEMAS[id]).toBeDefined();
    }
  });

  it('validates modul-ajar input schema and rejects missing elemenCP', () => {
    const invalid = MODULE_INPUT_SCHEMAS['modul-ajar'].safeParse({
      ...baseIdentity,
      elemenCP: '',
    });
    expect(invalid.success).toBe(false);

    const valid = MODULE_INPUT_SCHEMAS['modul-ajar'].safeParse({
      ...baseIdentity,
      fase: 'Fase E',
      elemenCP: 'Aljabar dan Fungsi',
      profilPelajarPancasila: ['Bernalar Kritis', 'Kreatif'],
      modelPembelajaran: 'Problem Based Learning',
      jumlahPertemuan: 2,
    });
    expect(valid.success).toBe(true);
  });

  it('normalizes lesson-planner output and renders semantic HTML with identity table', () => {
    const sampleOutput = {
      title: 'Rencana Pembelajaran SPLTV Kontekstual',
      summary: 'Sesi pembelajaran 90 menit berbasis PBL.',
      learningObjectives: ['Siswa mampu memodelkan masalah kontekstual ke dalam SPLTV'],
      prerequisiteKnowledge: ['SPLDV'],
      materialsAndMedia: ['LKPD', 'Papan Tulis'],
      iceBreaker: 'Tebak harga paket jajanan kantin',
      stages: [
        {
          phase: 'Pendahuluan',
          durationMinutes: 15,
          teacherActivities: ['Menyampaikan tujuan pembelajaran'],
          studentActivities: ['Menyimak dan merespons pertanyaan pemantik'],
        },
      ],
      differentiation: {
        content: 'Teks dan visual grafik',
        process: 'Kelompok heterogen',
        product: 'Poster atau presentasi singkat',
      },
      formativeCheck: ['Exit ticket 2 soal'],
      reflectionQuestions: ['Bagian mana yang paling menantang hari ini?'],
    };

    const identityBlock: DocumentIdentityBlock = {
      ...baseIdentity,
    };
    const model = normalizeModuleOutput('lesson-planner', sampleOutput, identityBlock);
    expect(model.requiresCover).toBe(true);
    expect(model.sections.length).toBeGreaterThan(4);

    const html = renderNormalizedModelToHtml(model);
    expect(html).toContain('<h1>Rencana Pembelajaran SPLTV Kontekstual</h1>');
    expect(html).toContain('SMA Negeri 1 Bandung');
    expect(html).toContain('<table>');
  });
});

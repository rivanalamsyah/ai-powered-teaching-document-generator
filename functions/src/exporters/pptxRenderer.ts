import PptxGenJSModule from 'pptxgenjs';
import type { NormalizedDocumentModel } from '@edudoc/shared';

type PptxConstructor = new () => {
  layout: string;
  author: string;
  title: string;
  addSlide: () => {
    background?: { color: string };
    addText: (text: string, options: Record<string, unknown>) => void;
    addTable: (rows: unknown[], options: Record<string, unknown>) => void;
  };
  write: (options: { outputType: string }) => Promise<Buffer | ArrayBuffer>;
};

const PptxGenJS: PptxConstructor =
  ((PptxGenJSModule as unknown as { default?: PptxConstructor }).default ??
    (PptxGenJSModule as unknown as PptxConstructor));

export async function renderPptxBuffer(model: NormalizedDocumentModel): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = model.identity.authorName || 'EduDoc AI';
  pptx.title = model.title;

  const id = model.identity;

  // Slide 1: Cover Slide
  const cover = pptx.addSlide();
  cover.background = { color: '1D4ED8' };
  cover.addText(id.institutionName.toUpperCase(), {
    x: 0.8,
    y: 0.9,
    w: 11.7,
    fontSize: 14,
    bold: true,
    color: 'BFDBFE',
  });
  cover.addText(model.title, {
    x: 0.8,
    y: 1.7,
    w: 11.7,
    h: 1.8,
    fontSize: 32,
    bold: true,
    color: 'FFFFFF',
  });
  cover.addText(`${id.subject} • ${id.gradeLevel} • ${id.curriculum}`, {
    x: 0.8,
    y: 3.9,
    w: 11.7,
    fontSize: 16,
    color: 'DBEAFE',
  });
  cover.addText(`Disusun oleh: ${id.authorName}   |   Tahun Ajaran ${id.academicYear}`, {
    x: 0.8,
    y: 6.4,
    w: 11.7,
    fontSize: 12,
    color: '93C5FD',
  });

  // Slide 2: Overview
  const overview = pptx.addSlide();
  overview.addText('Ringkasan & Identitas Materi', {
    x: 0.6,
    y: 0.4,
    w: 12,
    fontSize: 22,
    bold: true,
    color: '1E3A8A',
  });
  overview.addText(model.summary, {
    x: 0.6,
    y: 1.2,
    w: 12,
    h: 1.5,
    fontSize: 14,
    color: '334155',
  });
  overview.addTable(
    [
      [{ text: 'Mata Pelajaran', options: { bold: true, fill: { color: 'EFF6FF' } } }, { text: id.subject }],
      [{ text: 'Jenjang / Kelas', options: { bold: true, fill: { color: 'EFF6FF' } } }, { text: `${id.educationLevel.toUpperCase()} / ${id.gradeLevel}` }],
      [{ text: 'Topik', options: { bold: true, fill: { color: 'EFF6FF' } } }, { text: id.topic }],
      [{ text: 'Alokasi Waktu', options: { bold: true, fill: { color: 'EFF6FF' } } }, { text: id.timeAllocation || '-' }],
    ],
    { x: 0.6, y: 3.0, w: 12, fontSize: 12, border: { pt: 1, color: 'CBD5E1' } },
  );

  // Content Slides (up to 18 slides to keep deck crisp)
  for (const section of model.sections.slice(0, 18)) {
    const slide = pptx.addSlide();
    slide.addText(section.heading, {
      x: 0.6,
      y: 0.35,
      w: 12,
      fontSize: 20,
      bold: true,
      color: '1E3A8A',
    });

    const lines: string[] = [];
    if (section.callout) {
      lines.push(`${section.callout.title}: ${section.callout.content}`);
    }
    for (const p of section.paragraphs ?? []) lines.push(p);
    for (const b of section.bullets ?? []) lines.push(`• ${b}`);
    (section.numberedList ?? []).forEach((n, idx) => lines.push(`${idx + 1}. ${n}`));

    if (lines.length > 0) {
      slide.addText(lines.join('\n').slice(0, 1400), {
        x: 0.6,
        y: 1.1,
        w: 12,
        h: section.table ? 2.1 : 5.4,
        fontSize: 13,
        color: '1E293B',
        valign: 'top',
      });
    }

    if (section.table && section.table.headers.length > 0) {
      const tableRows = [
        section.table.headers.map((h) => ({
          text: h,
          options: { bold: true, fill: { color: 'EFF6FF' }, color: '1E3A8A' },
        })),
        ...section.table.rows.slice(0, 6).map((row) =>
          row.map((cell) => ({ text: cell.slice(0, 180) })),
        ),
      ];
      slide.addTable(tableRows, {
        x: 0.6,
        y: lines.length > 0 ? 3.3 : 1.2,
        w: 12,
        fontSize: 10,
        border: { pt: 0.5, color: 'CBD5E1' },
      });
    }

    slide.addText(`${model.footerNote || 'EduDoc AI'}`, {
      x: 0.6,
      y: 7.0,
      w: 10,
      fontSize: 9,
      color: '64748B',
    });
  }

  const out = await pptx.write({ outputType: 'nodebuffer' });
  return Buffer.isBuffer(out) ? out : Buffer.from(out as ArrayBuffer);
}

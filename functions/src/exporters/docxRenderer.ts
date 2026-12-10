import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import type { NormalizedDocumentModel } from '@edudoc/shared';

function makeCell(text: string, isHeader = false): TableCell {
  return new TableCell({
    shading: isHeader ? { type: ShadingType.SOLID, color: 'EFF6FF', fill: 'EFF6FF' } : undefined,
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    children: text.split('\n').map(
      (line) =>
        new Paragraph({
          children: [
            new TextRun({
              text: line,
              bold: isHeader,
              size: 20,
              color: isHeader ? '1E3A8A' : '1E293B',
            }),
          ],
        }),
    ),
  });
}

export async function renderDocxBuffer(model: NormalizedDocumentModel): Promise<Buffer> {
  const children: (Paragraph | Table)[] = [];
  const id = model.identity;

  if (model.requiresCover) {
    children.push(
      new Paragraph({ spacing: { before: 1600 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: id.institutionName.toUpperCase(), bold: true, size: 28, color: '1D4ED8' })] }),
      new Paragraph({ spacing: { before: 600, after: 300 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: model.title, bold: true, size: 44, color: '0F172A' })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: model.subtitle || '', size: 24, color: '475569' })] }),
      new Paragraph({ spacing: { before: 1200 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: `Disusun Oleh: ${id.authorName}`, bold: true, size: 24 })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `Mata Pelajaran: ${id.subject} • ${id.gradeLevel}`, size: 22, color: '475569' })] }),
      new Paragraph({ spacing: { after: 400 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: `Tahun Ajaran ${id.academicYear}${id.semester ? ` • Semester ${id.semester}` : ''}`, size: 22, color: '475569' })] }),
      new Paragraph({ children: [new PageBreak()] }),
    );
  } else {
    children.push(
      new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: model.title, bold: true, color: '0F172A' })] }),
      new Paragraph({ spacing: { after: 200 }, children: [new TextRun({ text: model.subtitle || '', italics: true, color: '475569' })] }),
    );
  }

  // Identity Table
  children.push(
    new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 120, after: 120 }, children: [new TextRun({ text: 'Identitas Dokumen', bold: true, color: '1D4ED8' })] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
        insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
      },
      rows: [
        new TableRow({ children: [makeCell('Satuan Pendidikan', true), makeCell(id.institutionName), makeCell('Mata Pelajaran', true), makeCell(id.subject)] }),
        new TableRow({ children: [makeCell('Nama Pendidik', true), makeCell(`${id.authorName}${id.authorIdNumber ? ` (${id.authorIdNumber})` : ''}`), makeCell('Jenjang / Kelas', true), makeCell(`${id.educationLevel.toUpperCase()} / ${id.gradeLevel}`)] }),
        new TableRow({ children: [makeCell('Kurikulum', true), makeCell(id.curriculum), makeCell('Tahun Ajaran', true), makeCell(`${id.academicYear}${id.semester ? ` (${id.semester})` : ''}`)] }),
        new TableRow({ children: [makeCell('Topik / Materi', true), makeCell(id.topic), makeCell('Alokasi Waktu', true), makeCell(id.timeAllocation || '-')] }),
      ],
    }),
  );

  if (model.summary) {
    children.push(
      new Paragraph({
        spacing: { before: 200, after: 200 },
        shading: { type: ShadingType.SOLID, color: 'F1F5F9', fill: 'F1F5F9' },
        children: [
          new TextRun({ text: 'Ringkasan: ', bold: true, size: 20 }),
          new TextRun({ text: model.summary, size: 20 }),
        ],
      }),
    );
  }

  for (const section of model.sections) {
    children.push(
      new Paragraph({
        heading: section.level === 3 ? HeadingLevel.HEADING_3 : HeadingLevel.HEADING_2,
        keepNext: true,
        spacing: { before: 240, after: 100 },
        children: [new TextRun({ text: section.heading, bold: true, color: '1E3A8A' })],
      }),
    );

    if (section.callout) {
      children.push(
        new Paragraph({
          spacing: { after: 120 },
          shading: { type: ShadingType.SOLID, color: 'EFF6FF', fill: 'EFF6FF' },
          children: [
            new TextRun({ text: `${section.callout.title}: `, bold: true, size: 20, color: '1D4ED8' }),
            new TextRun({ text: section.callout.content, size: 20 }),
          ],
        }),
      );
    }

    for (const p of section.paragraphs ?? []) {
      children.push(new Paragraph({ spacing: { after: 100 }, children: [new TextRun({ text: p, size: 21 })] }));
    }

    for (const b of section.bullets ?? []) {
      children.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 60 }, children: [new TextRun({ text: b, size: 21 })] }));
    }

    (section.numberedList ?? []).forEach((item, idx) => {
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [new TextRun({ text: `${idx + 1}. ${item}`, size: 21 })],
        }),
      );
    });

    if (section.table && section.table.headers.length > 0) {
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({ tableHeader: true, cantSplit: true, children: section.table.headers.map((h) => makeCell(h, true)) }),
            ...section.table.rows.map(
              (row) => new TableRow({ cantSplit: true, children: row.map((cell) => makeCell(cell, false)) }),
            ),
          ],
        }),
      );
    }
  }

  const doc = new Document({
    creator: id.authorName,
    title: model.title,
    description: model.summary,
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 }, // Standard A4 (210mm x 297mm in twips)
            margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }, // 1-inch professional margins
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [new TextRun({ text: `${model.title} • ${id.institutionName}`, size: 16, color: '64748B' })],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: `${model.footerNote || 'EduDoc AI'}   |   Halaman `, size: 16, color: '64748B' }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '64748B' }),
                  new TextRun({ text: ' dari ', size: 16, color: '64748B' }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: '64748B' }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}

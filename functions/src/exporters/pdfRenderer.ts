import PdfPrinter from 'pdfmake';
import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces.js';
import type { NormalizedDocumentModel } from '@edudoc/shared';

const fonts = {
  Helvetica: {
    normal: 'Helvetica',
    bold: 'Helvetica-Bold',
    italics: 'Helvetica-Oblique',
    bolditalics: 'Helvetica-BoldOblique',
  },
};

export async function renderPdfBuffer(model: NormalizedDocumentModel): Promise<Buffer> {
  const printer = new PdfPrinter(fonts);
  const id = model.identity;
  const content: Content[] = [];

  if (model.requiresCover) {
    content.push(
      { text: id.institutionName.toUpperCase(), style: 'coverInst', margin: [0, 100, 0, 20] },
      { text: model.title, style: 'coverTitle', margin: [0, 10, 0, 12] },
      { text: model.subtitle || '', style: 'coverSub', margin: [0, 0, 0, 60] },
      { text: `Disusun Oleh: ${id.authorName}`, style: 'coverMeta', margin: [0, 0, 0, 6] },
      { text: `${id.subject} • ${id.gradeLevel}`, style: 'coverMeta', margin: [0, 0, 0, 6] },
      { text: `Tahun Ajaran ${id.academicYear}${id.semester ? ` • Semester ${id.semester}` : ''}`, style: 'coverMeta', pageBreak: 'after' },
    );
  } else {
    content.push(
      { text: model.title, style: 'docTitle' },
      { text: model.subtitle || '', style: 'docSubtitle', margin: [0, 0, 0, 12] },
    );
  }

  content.push(
    { text: 'Identitas Dokumen', style: 'h2' },
    {
      table: {
        widths: ['20%', '30%', '20%', '30%'],
        body: [
          [
            { text: 'Satuan Pendidikan', bold: true, fillColor: '#EFF6FF' },
            id.institutionName,
            { text: 'Mata Pelajaran', bold: true, fillColor: '#EFF6FF' },
            id.subject,
          ],
          [
            { text: 'Nama Pendidik', bold: true, fillColor: '#EFF6FF' },
            id.authorName,
            { text: 'Jenjang / Kelas', bold: true, fillColor: '#EFF6FF' },
            `${id.educationLevel.toUpperCase()} / ${id.gradeLevel}`,
          ],
          [
            { text: 'Kurikulum', bold: true, fillColor: '#EFF6FF' },
            id.curriculum,
            { text: 'Tahun Ajaran', bold: true, fillColor: '#EFF6FF' },
            `${id.academicYear}${id.semester ? ` (${id.semester})` : ''}`,
          ],
          [
            { text: 'Topik / Materi', bold: true, fillColor: '#EFF6FF' },
            id.topic,
            { text: 'Alokasi Waktu', bold: true, fillColor: '#EFF6FF' },
            id.timeAllocation || '-',
          ],
        ],
      },
      layout: 'lightHorizontalLines',
      margin: [0, 4, 0, 12],
    },
  );

  if (model.summary) {
    content.push({
      text: [{ text: 'Ringkasan: ', bold: true }, model.summary],
      margin: [0, 0, 0, 12],
      fontSize: 10,
      color: '#334155',
    });
  }

  for (const section of model.sections) {
    content.push({ text: section.heading, style: section.level === 3 ? 'h3' : 'h2' });

    if (section.callout) {
      content.push({
        table: {
          widths: ['*'],
          body: [
            [
              {
                text: [{ text: `${section.callout.title}: `, bold: true, color: '#1D4ED8' }, section.callout.content],
                fillColor: '#EFF6FF',
                margin: [6, 6, 6, 6],
              },
            ],
          ],
        },
        layout: 'noBorders',
        margin: [0, 4, 0, 8],
      });
    }

    for (const p of section.paragraphs ?? []) {
      content.push({ text: p, margin: [0, 0, 0, 6], fontSize: 10 });
    }

    if (section.bullets && section.bullets.length > 0) {
      content.push({ ul: section.bullets, margin: [0, 0, 0, 8], fontSize: 10 });
    }

    if (section.numberedList && section.numberedList.length > 0) {
      content.push({ ol: section.numberedList, margin: [0, 0, 0, 8], fontSize: 10 });
    }

    if (section.table && section.table.headers.length > 0) {
      const colCount = section.table.headers.length;
      content.push({
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths: Array(colCount).fill('*'),
          body: [
            section.table.headers.map((h) => ({ text: h, bold: true, fillColor: '#EFF6FF', color: '#1E3A8A', fontSize: 9 })),
            ...section.table.rows.map((r) => r.map((c) => ({ text: c, fontSize: 9 }))),
          ],
        },
        layout: 'lightHorizontalLines',
        margin: [0, 4, 0, 12],
      });
    }
  }

  const docDefinition: TDocumentDefinitions = {
    pageSize: 'A4',
    pageMargins: [40, 56, 40, 56],
    defaultStyle: { font: 'Helvetica', fontSize: 10, lineHeight: 1.35, color: '#0F172A' },
    info: {
      title: model.title,
      author: id.authorName,
      subject: id.subject,
      creator: 'EduDoc AI',
    },
    header: (currentPage) =>
      currentPage === 1 && model.requiresCover
        ? ''
        : {
            text: `${model.title} • ${id.institutionName}`,
            alignment: 'right',
            fontSize: 8,
            color: '#64748B',
            margin: [40, 20, 40, 0],
          },
    footer: (currentPage, pageCount) => ({
      text: `${model.footerNote || 'EduDoc AI'}   |   Halaman ${currentPage} dari ${pageCount}`,
      alignment: 'center',
      fontSize: 8,
      color: '#64748B',
      margin: [40, 10, 40, 0],
    }),
    styles: {
      coverInst: { fontSize: 13, bold: true, color: '#1D4ED8', alignment: 'center' },
      coverTitle: { fontSize: 22, bold: true, color: '#0F172A', alignment: 'center' },
      coverSub: { fontSize: 12, color: '#475569', alignment: 'center' },
      coverMeta: { fontSize: 11, color: '#334155', alignment: 'center' },
      docTitle: { fontSize: 17, bold: true, color: '#0F172A', margin: [0, 0, 0, 4] },
      docSubtitle: { fontSize: 10, italics: true, color: '#475569' },
      h2: { fontSize: 12, bold: true, color: '#1E3A8A', margin: [0, 12, 0, 6] },
      h3: { fontSize: 11, bold: true, color: '#1E293B', margin: [0, 8, 0, 4] },
    },
    content,
  };

  const pdfDoc = printer.createPdfKitDocument(docDefinition);
  return new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    pdfDoc.on('data', (chunk: Buffer) => chunks.push(chunk));
    pdfDoc.on('end', () => resolve(Buffer.concat(chunks)));
    pdfDoc.on('error', reject);
    pdfDoc.end();
  });
}

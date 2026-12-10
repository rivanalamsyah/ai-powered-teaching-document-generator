import ExcelJS from 'exceljs';
import type { NormalizedDocumentModel } from '@edudoc/shared';

function sanitizeSheetName(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[\\/*?:[\]]/g, '').trim().slice(0, 28);
  return cleaned.length > 0 ? cleaned : fallback;
}

export async function renderXlsxBuffer(model: NormalizedDocumentModel): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = model.identity.authorName || 'EduDoc AI';
  workbook.created = new Date();

  // Sheet 1: Ringkasan & Identitas
  const infoSheet = workbook.addWorksheet('Identitas & Ringkasan');
  infoSheet.columns = [
    { header: 'Field', key: 'field', width: 26 },
    { header: 'Nilai', key: 'value', width: 70 },
  ];

  const id = model.identity;
  const infoRows = [
    ['Judul Dokumen', model.title],
    ['Subjudul', model.subtitle || '-'],
    ['Satuan Pendidikan', id.institutionName],
    ['Nama Pendidik', id.authorName],
    ['NIP / NUPTK', id.authorIdNumber || '-'],
    ['Jenjang / Kelas', `${id.educationLevel.toUpperCase()} / ${id.gradeLevel}`],
    ['Mata Pelajaran', id.subject],
    ['Kurikulum', id.curriculum],
    ['Tahun Ajaran / Semester', `${id.academicYear}${id.semester ? ` (${id.semester})` : ''}`],
    ['Topik / Materi', id.topic],
    ['Alokasi Waktu', id.timeAllocation || '-'],
    ['Ringkasan', model.summary],
  ];
  infoRows.forEach(([field, value]) => infoSheet.addRow({ field, value }));

  infoSheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
  });

  // Table sheets
  let tableIdx = 0;
  for (const section of model.sections) {
    if (section.table && section.table.headers.length > 0) {
      tableIdx += 1;
      const sheetName = sanitizeSheetName(`${tableIdx}. ${section.heading}`, `Tabel_${tableIdx}`);
      const sheet = workbook.addWorksheet(sheetName);
      sheet.addRow(section.table.headers);
      sheet.getRow(1).eachCell((cell) => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
        cell.alignment = { vertical: 'middle', wrapText: true };
      });

      for (const row of section.table.rows) {
        const parsedRow = row.map((val) => (/^\d+(\.\d+)?$/.test(val.trim()) ? Number(val.trim()) : val));
        const added = sheet.addRow(parsedRow);
        added.eachCell((cell) => {
          cell.alignment = { vertical: 'top', wrapText: true };
        });
      }

      // Add automatic SUM formula row if any numeric column exists (e.g. Skor, Bobot, JP)
      const dataRowCount = section.table.rows.length;
      if (dataRowCount > 0) {
        const numericColIndices: number[] = [];
        section.table.headers.forEach((_, colIdx) => {
          const allNumeric = section.table!.rows.every((r) => /^\d+(\.\d+)?$/.test((r[colIdx] ?? '').trim()));
          if (allNumeric) numericColIndices.push(colIdx);
        });
        if (numericColIndices.length > 0) {
          const summaryRowValues = section.table.headers.map((_, colIdx) => {
            if (colIdx === 0 && !numericColIndices.includes(0)) return 'TOTAL';
            if (numericColIndices.includes(colIdx)) {
              const colLetter = String.fromCharCode(65 + colIdx);
              return { formula: `SUM(${colLetter}2:${colLetter}${dataRowCount + 1})` };
            }
            return '';
          });
          const totalRow = sheet.addRow(summaryRowValues);
          totalRow.font = { bold: true };
        }
      }

      sheet.headerFooter.oddHeader = `&C${model.title}`;
      sheet.headerFooter.oddFooter = `&C${model.footerNote || 'EduDoc AI'} — Halaman &P dari &N`;

      sheet.columns.forEach((col) => {
        col.width = 24;
      });
    }
  }

  // Content overview sheet for non-table sections
  const contentSheet = workbook.addWorksheet('Konten Terstruktur');
  contentSheet.columns = [
    { header: 'Bagian', key: 'section', width: 32 },
    { header: 'Isi Konten', key: 'content', width: 85 },
  ];
  contentSheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
  });

  for (const section of model.sections) {
    const combined = [
      ...(section.callout ? [`[${section.callout.title}] ${section.callout.content}`] : []),
      ...(section.paragraphs ?? []),
      ...(section.bullets ?? []).map((b) => `• ${b}`),
      ...(section.numberedList ?? []).map((n, i) => `${i + 1}. ${n}`),
    ].join('\n');
    if (combined.trim().length > 0) {
      const r = contentSheet.addRow({ section: section.heading, content: combined });
      r.eachCell((c) => {
        c.alignment = { vertical: 'top', wrapText: true };
      });
    }
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

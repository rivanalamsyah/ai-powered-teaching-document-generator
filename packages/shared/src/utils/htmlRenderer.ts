import type { NormalizedDocumentModel } from '../types/domain.js';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatCell(text: string): string {
  return escapeHtml(text).replace(/\n/g, '<br />');
}

export function renderNormalizedModelToHtml(model: NormalizedDocumentModel): string {
  const parts: string[] = [];

  parts.push(`<h1>${escapeHtml(model.title)}</h1>`);
  if (model.subtitle) {
    parts.push(`<p><strong>${escapeHtml(model.subtitle)}</strong></p>`);
  }

  // Identitas Pendidikan Table
  const id = model.identity;
  parts.push(`<h2>Identitas Dokumen</h2>`);
  parts.push(`<table><tbody>
    <tr><th>Satuan Pendidikan</th><td>${escapeHtml(id.institutionName)}</td><th>Mata Pelajaran</th><td>${escapeHtml(id.subject)}</td></tr>
    <tr><th>Nama Pendidik</th><td>${escapeHtml(id.authorName)}${id.authorIdNumber ? ` (${escapeHtml(id.authorIdNumber)})` : ''}</td><th>Jenjang / Kelas</th><td>${escapeHtml(id.educationLevel.toUpperCase())} / ${escapeHtml(id.gradeLevel)}</td></tr>
    <tr><th>Kurikulum</th><td>${escapeHtml(id.curriculum)}</td><th>Tahun Ajaran / Semester</th><td>${escapeHtml(id.academicYear)}${id.semester ? ` • ${escapeHtml(id.semester)}` : ''}</td></tr>
    <tr><th>Topik / Materi</th><td>${escapeHtml(id.topic)}</td><th>Alokasi Waktu</th><td>${escapeHtml(id.timeAllocation || '-')}</td></tr>
  </tbody></table>`);

  if (model.summary) {
    parts.push(`<blockquote><p><strong>Ringkasan:</strong> ${escapeHtml(model.summary)}</p></blockquote>`);
  }

  for (const section of model.sections) {
    const tag = section.level === 1 ? 'h1' : section.level === 3 ? 'h3' : 'h2';
    parts.push(`<${tag}>${escapeHtml(section.heading)}</${tag}>`);

    if (section.callout) {
      parts.push(
        `<blockquote><p><strong>${escapeHtml(section.callout.title)}:</strong> ${escapeHtml(section.callout.content)}</p></blockquote>`,
      );
    }

    if (section.paragraphs) {
      for (const p of section.paragraphs) {
        parts.push(`<p>${formatCell(p)}</p>`);
      }
    }

    if (section.bullets && section.bullets.length > 0) {
      parts.push(`<ul>${section.bullets.map((b) => `<li>${formatCell(b)}</li>`).join('')}</ul>`);
    }

    if (section.numberedList && section.numberedList.length > 0) {
      parts.push(`<ol>${section.numberedList.map((n) => `<li>${formatCell(n)}</li>`).join('')}</ol>`);
    }

    if (section.table) {
      const thead = `<thead><tr>${section.table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${section.table.rows
        .map((row) => `<tr>${row.map((cell) => `<td>${formatCell(cell)}</td>`).join('')}</tr>`)
        .join('')}</tbody>`;
      parts.push(`<table>${thead}${tbody}</table>`);
    }
  }

  if (model.footerNote) {
    parts.push(`<hr /><p><em>${escapeHtml(model.footerNote)}</em></p>`);
  }

  return parts.join('\n');
}

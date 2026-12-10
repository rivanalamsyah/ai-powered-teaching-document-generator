# EduDoc AI — Professional Document Quality Standards

## 1. Standar Layout Cetak & Office
- **Ukuran Halaman**: A4 standar (`210mm × 297mm`, `11906 × 16838 twips` pada DOCX, `pageSize: 'A4'` pada PDF, `@page { size: A4; margin: 20mm 18mm; }` pada CSS print).
- **Margin**: 1 inci (`1440 twips`) pada DOCX; `40pt / 56pt` pada PDF.
- **Anti-Orphan Heading**: `keepNext: true` pada DOCX dan `break-after: avoid` pada HTML/Print.
- **Anti-Split Table Rows**: `cantSplit: true` pada DOCX, `dontBreakRows: true` pada PDF, dan `break-inside: avoid` pada Print CSS.
- **Header, Footer & Nomor Halaman**: Aktif otomatis pada DOCX, PDF, dan XLSX.
- **Cover Halaman Depan**: Otomatis untuk dokumen formal (Modul Ajar, RPP, LKPD, Bahan Ajar, Asesmen, Prota/Promes, Academic Planner).

## 2. Format Khusus per Jenis Output
- **DOCX**: Dokumen naratif & tabel siap sunting di Microsoft Word / LibreOffice Writer.
- **PDF**: Dokumen siap cetak & dibagikan dengan 3 mode khusus asesmen (*Soal Tanpa Jawaban*, *Kunci Jawaban*, *Soal + Pembahasan*).
- **XLSX**: Multi-sheet (*Identitas*, per-tabel, *Konten Terstruktur*) dengan formula otomatis `=SUM(...)` pada kolom numerik (Skor, Bobot, JP).
- **PPTX**: Widescreen 16:9 dengan slide cover biru profesional, slide ringkasan/identitas, dan slide konten/tabel terstruktur.

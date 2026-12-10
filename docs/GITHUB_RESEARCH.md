# GitHub Open-Source Repository Research & Evaluation

Dokumen ini merangkum hasil riset terhadap 10 repositori open-source (6 referensi aplikasi pendidikan dan 4 referensi document generation) dengan evaluasi lisensi, arsitektur, manfaat, risiko, dan keputusan integrasi ke **EduDoc AI**.

---

## 1. Referensi Aplikasi Pendidikan

| Repository | Lisensi | Fitur & Pola yang Dipelajari | Risiko / Batasan | Keputusan Integrasi |
| :--- | :--- | :--- | :--- | :--- |
| `michael-borck/lesson-loom` | **MIT** | Modular lesson planning & curriculum-aligned scaffolding. | Stack berbeda (non-Firebase). | **Referensi Pola Desain** — pola struktur *Lesson Planner* & diferensiasi diadaptasi secara native di TypeScript. |
| `AI-Teacher-Assistant/AI_TEACHER_ASSISTANT` | **MIT** | Alur percakapan asisten guru, penyederhanaan materi, dan bantuan penilaian. | Stack Python/Streamlit; tidak menggunakan Firebase Spark. | **Referensi Pola Desain** — alur *AI Teaching Assistant* & context bar diimplementasikan ulang di React + `apps/api`. |
| `epaproditus/claw-ed` | **MIT** | Workflow edukasi terstruktur dan interaksi berbasis referensi. | Arsitektur backend berbeda. | **Referensi Pola Desain** — konsep *Reference Grounding* diterapkan pada `Reference Manager`. |
| `ellmos-ai/worksheet-generator` | **MIT** | Struktur Lembar Kerja Peserta Didik (aktivitas bertahap, ruang jawaban siap cetak, latihan). | Stack berbeda. | **Referensi Pola Desain** — pola layout LKPD siap cetak diadaptasi pada `lkpd` normalizer & renderer. |
| `Robyn-Collie/QuizWeaver` | **AGPL-3.0** | Konsep variasi tipe soal, distribusi kesulitan, dan penyusunan kuis. | **Risiko Lisensi Tinggi (Strong Copyleft AGPL-3.0)** — menyalin kode mewajibkan publikasi seluruh source code layanan jaringan. | **TIDAK DISALIN / TIDAK DIINTEGRASIKAN.** Hanya dipelajari konsep pedagogis umum; implementasi *Bank Soal* ditulis 100% dari nol. |
| `Tahsan0619/Tutorix` | *Tidak terindeks jelas* | Ide UX dashboard pendidik & asisten belajar. | **Risiko Lisensi** (tanpa lisensi eksplisit = *all rights reserved*). | **TIDAK DISALIN / TIDAK DIINTEGRASIKAN.** |

---

## 2. Referensi Document Generation (Diintegrasikan Langsung)

| Repository | Lisensi | Peran di EduDoc AI | Status Integrasi |
| :--- | :--- | :--- | :--- |
| `dolanmiu/docx` | **MIT** | Membangun file `.docx` terstruktur dari `NormalizedDocumentModel` (A4, cover, header/footer, nomor halaman, `keepNext`, `cantSplit`). | **Diintegrasikan Penuh** (`functions/src/exporters/docxRenderer.ts`). |
| `open-xml-templating/docxtemplater` (+ `pizzip`) | **MIT (Core)** | Pengisian template `.docx` kustom sekolah & inspeksi struktur arsip OpenXML (`word/document.xml`) pada pengujian. | **Diintegrasikan** (`functions` & `apps/api`). Modul berbayar komersial tidak digunakan. |
| `gitbrent/PptxGenJS` | **MIT** | Generasi presentasi `.pptx` widescreen 16:9 (cover, ringkasan, slide materi & tabel, footer). | **Diintegrasikan Penuh** (`functions/src/exporters/pptxRenderer.ts`). |
| `exceljs/exceljs` | **MIT** | Generasi `.xlsx` multi-sheet dengan styling, formula otomatis (`=SUM(...)`), header/footer cetak, serta ekstraksi `.xlsx` pada Reference Manager. | **Diintegrasikan Penuh** (`xlsxRenderer.ts` & `referenceReader.ts`). |

---

## 3. Atribusi Lisensi
Seluruh library pihak ketiga yang terpasang menggunakan lisensi permisif (**MIT / Apache-2.0 / BSD-3-Clause**) yang kompatibel penuh dengan penggunaan komersial maupun pendidikan.

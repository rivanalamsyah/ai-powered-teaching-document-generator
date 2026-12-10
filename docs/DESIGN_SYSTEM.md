# Design System — EduDoc AI

**Versi:** 2.0 (Intelligent Teaching Workspace)  
**Stack:** Tailwind CSS v4 (`@theme`), Radix UI Primitives, Lucide React, Motion (`motion/react`), `cmdk`, Sonner.

---

## 1. Visual Direction & Brand Identity

EduDoc AI dirancang sebagai **Intelligent Teaching Workspace** untuk guru, dosen, dan instruktur dengan karakter produktivitas SaaS modern:
- Bersih, fokus pada konten dokumen dan produktivitas tanpa dekorasi berlebihan.
- Palet utama **Cobalt Blue & Indigo** (`#2563EB` / `#4F46E5`) sebagai identitas teknologi AI pendidikan, dipadukan netral slate/cool-white di mode terang dan obsidian slate di mode gelap.
- Gradien digunakan **terbatas** hanya pada aksen CTA AI (`variant="ai"`), brand mark, dan highlight panel pembuatan dokumen cepat.

---

## 2. Design Tokens (`apps/web/src/styles/globals.css`)

| Token | Light Mode | Dark Mode | Fungsi |
| :--- | :--- | :--- | :--- |
| `--background` | `#f9fafc` | `#090d16` | Kanvas utama aplikasi |
| `--surface` | `#f4f6fa` | `#0e1422` | Permukaan sekunder (header tabel, panel info) |
| `--card` | `#ffffff` | `#111827` | Kartu konten & editor surface |
| `--foreground` | `#0f172a` | `#f1f5f9` | Teks utama kontras tinggi |
| `--muted-foreground` | `#5b677d` | `#94a3b8` | Teks deskripsi, metadata, label sekunder |
| `--primary` | `#2563eb` | `#3b82f6` | Aksi utama, tautan, indikator aktif |
| `--indigo` | `#4f46e5` | `#6366f1` | Aksen gradien AI |
| `--secondary` | `#eff4ff` | `#17233b` | Highlight lembut & latar badge |
| `--border` | `#e4e8f0` | `#1e293b` | Garis pemisah 1px |
| `--success` | `#059669` | `#10b981` | Status berhasil / terverifikasi / published |
| `--warning` | `#d97706` | `#f59e0b` | Status draft / butuh pemeriksaan guru |
| `--destructive` | `#dc2626` | `#ef4444` | Aksi hapus & validasi error |

---

## 3. Tipografi & Skala Hierarki

- **Display / Headings (`--font-display`):** `Plus Jakarta Sans` (weight `500–800`, `letter-spacing: -0.02em`).
- **Body / UI (`--font-sans`):** `Inter` (weight `400–700`, optical tabular numerals untuk angka metrik).
- **Monospace (`--font-mono`):** `JetBrains Mono` untuk versi (`v1`), skor rubrik, tanggal ISO, badge format file, dan shortcut keyboard (`Ctrl+K`).
- **Editorial Prose (`.edudoc-prose`):** `line-height: 1.75`, ukuran `0.96rem`, margin halaman cetak A4 (`20mm 18mm`).

---

## 4. Radius, Elevation & Motion

- **Radius:** `rounded-lg` (`0.5rem`) untuk input & tombol, `rounded-xl` (`0.875rem`) untuk kartu standar, `rounded-2xl` (`1rem`) untuk dialog & panel editor.
- **Motion:** Dibungkus `<MotionConfig reducedMotion="user">` agar otomatis menghormati preferensi `prefers-reduced-motion` di sistem operasi pengguna.

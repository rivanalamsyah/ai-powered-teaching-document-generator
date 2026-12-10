# Responsive Design & Accessibility Guidelines — EduDoc AI

**Target Standar:** WCAG 2.2 AA & dukungan penuh viewport `320px` hingga `1920px`.

---

## 1. Sistem Grid & Breakpoint

| Breakpoint | Lebar Target | Perilaku Layout |
| :--- | :--- | :--- |
| Mobile (`base` / `< 640px`) | `320px`, `360px`, `375px`, `390px`, `430px` | Single-column (`grid-cols-1`), sidebar tersembunyi ke dalam Mobile Drawer (`Sheet`), tabel dibungkus `overflow-x-auto`, tombol aksi `flex-wrap`. |
| Tablet (`sm`/`md`, `640px–1023px`) | `768px` | Grid adaptif 2 kolom (`sm:grid-cols-2`), Mobile Drawer tetap aktif agar area konten leluasa. |
| Laptop (`lg`, `1024px–1279px`) | `1024px` | Desktop collapsible sidebar aktif (`260px` atau `68px`), grid 3–4 kolom metrik & 12-col workspace. |
| Desktop (`xl`/`2xl`, `>= 1280px`) | `1280px`, `1440px`, `1920px` | Kontainer utama dibatasi `max-w-7xl` agar garis baca nyaman; panel Outline Editor (`w-60`) & panel Spesifikasi Generator (`lg:col-span-4`) tampil berdampingan. |

---

## 2. Pencegahan Overflow & Clipping

- Container utama `AppShell` memakai `overflow-x-hidden` dan area konten memakai `min-w-0 flex-1`.
- Seluruh `<table>` (Documents, Academic Planner Monthly/Table, Admin Users/RBAC Matrix, History, Rubric Interactive Matrix) berada di dalam wrapper `overflow-x-auto` dengan `min-w` eksplisit pada kolom krusial.
- Kalender 7 kolom pada `AcademicPlannerPage` menggunakan `min-w-[540px]` di dalam `overflow-x-auto` agar sel tanggal tetap terbaca di layar `320px`.
- Dialog (`DialogContent`) memakai `w-[calc(100vw-2rem)] max-h-[90vh] overflow-y-auto` agar modal tidak pernah terpotong di layar kecil.

---

## 3. Aksesibilitas (WCAG 2.2 AA)

- **Skip Link:** Tautan "Lewati ke konten utama" (`#main-content`) muncul saat fokus keyboard (`Tab`).
- **Accessible Names:** Seluruh icon-only buttons menggunakan `IconButton` dengan `aria-label` dan `title`, atau `sr-only`.
- **Keyboard Navigation:** Didukung penuh oleh Radix Dialog, DropdownMenu, Tabs, Tooltip, Switch, dan Command Palette (`cmdk` dengan `Ctrl+K` / `Esc`).
- **Reduced Motion:** `MotionConfig reducedMotion="user"` + CSS `@media (prefers-reduced-motion: reduce)` menonaktifkan transisi bagi pengguna sensitif gerak.
- **Form Feedback:** `FormError` memakai `role="alert"` dan dihubungkan ke status input `aria-invalid`.

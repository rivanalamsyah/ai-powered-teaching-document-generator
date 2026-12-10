# UI Component Inventory — EduDoc AI

Daftar komponen UI reusable yang terimplementasi di `apps/web/src/components/`.

---

## 1. Core Primitives (`apps/web/src/components/ui/`)

| Komponen | Sumber / Primitive | Varian & Fitur Utama |
| :--- | :--- | :--- |
| `Button`, `IconButton`, `ButtonGroup` | `@radix-ui/react-slot`, `cva` | `default`, `ai`, `secondary`, `outline`, `ghost`, `destructive`, `link`; `loading` spinner; `xs/sm/default/lg/icon` |
| `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` | Native + Tailwind tokens | Mendukung prop `interactive` (hover elevation & border accent) |
| `Badge`, `StatusBadge`, `Skeleton`, `LoadingSkeleton` | `cva` | Semantic status dot (`draft`, `published`, `ready`, `active`, `suspended`, `failed`, `uploading`) |
| `Input`, `Textarea`, `Select`, `Label`, `SearchInput`, `FormField`, `FormError`, `FormDescription` | Native + CSS chevron | Focus ring konsisten, clear button pada `SearchInput`, ARIA `role="alert"` pada `FormError` |
| `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogFooter` | `@radix-ui/react-dialog` | Focus trap, Esc close, backdrop blur halus |
| `Sheet`, `SheetContent`, `SheetHeader`, `SheetTitle`, `SheetDescription` | `@radix-ui/react-dialog` | Mobile navigation drawer & contextual side panels |
| `DropdownMenu`, `DropdownMenuItem`, `DropdownMenuSeparator`, `DropdownMenuLabel` | `@radix-ui/react-dropdown-menu` | Menu aksi dokumen & profil pengguna dengan navigasi keyboard |
| `Tooltip`, `TooltipProvider`, `SimpleTooltip` | `@radix-ui/react-tooltip` | Tooltip untuk tombol ikon & collapsed sidebar rail |
| `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`, `SegmentedControl` | `@radix-ui/react-tabs` | Tab navigasi & segmented control dengan badge count |
| `Switch` | `@radix-ui/react-switch` | Toggle pengaturan sistem (mis. Maintenance Mode) |
| `Avatar`, `AvatarGroup` | Custom + image fallback | Inisial otomatis & ring border |

---

## 2. Application Layout, Auth & Common (`apps/web/src/components/`)

- `BrandMark` (`common/BrandMark.tsx`): Logo SVG geometris EduDoc AI (mode terang/gelap & inverted).
- `AppShell` (`layout/AppShell.tsx`): Collapsible desktop sidebar (`260px` ↔ `68px`), mobile drawer (`Sheet`), sticky topbar dengan `Breadcrumbs`, `Ctrl+K` trigger, theme toggle, notification popover, user dropdown, dan dialog bantuan.
- `GlobalSearchDialog` (`layout/GlobalSearchDialog.tsx`): Command Palette berbasis `cmdk` untuk pencarian cepat 20 modul, dokumen tersimpan, navigasi, dan toggle tema.
- `AuthLayout` (`auth/AuthLayout.tsx`) & `PasswordStrengthMeter` (`auth/PasswordStrengthMeter.tsx`): Layout autentikasi 2 kolom + meter kekuatan kata sandi real-time.
- `PageContainer`, `PageHeader`, `SectionHeader`, `Breadcrumbs`, `MetricCard`, `FilterBar`, `Stepper`, `ProgressIndicator`, `FileTypeIcon`, `EmptyState`, `ErrorState`, `SuccessState`, `ConfirmDialog` (`common/CommonUI.tsx`).
- `ChartContainer`, `HorizontalBarChart`, `ScoreDistributionBars` (`common/Charts.tsx`): Visualisasi data berbasis proporsi nilai aktual (tanpa angka dummy).
- `SmartDocumentEditor` (`editor/SmartDocumentEditor.tsx`) & `RubricInteractiveEditor` (`editor/RubricInteractiveEditor.tsx`).

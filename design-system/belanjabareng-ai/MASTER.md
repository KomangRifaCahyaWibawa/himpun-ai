# BelanjaBareng AI — Design System

**Status:** Phase 2 (UI/UX & frontend, dummy data)
**Sumber utama:** `PRD.md` §2 — modern minimalist + SaaS dashboard
**Implementasi:** Tailwind CSS v4 tokens di `client/src/index.css`, komponen di `client/src/components/`

---

## 1. Prinsip

1. **Tenang dan jelas.** Putih, hijau hutan, garis tipis. Tidak ada dekorasi yang tidak membantu keputusan.
2. **Keputusan di tangan manusia.** Status, harga, dan tombol aksi harus terbaca sebelum pengguna menekan apa pun.
3. **Data, bukan ornamen.** Angka rupiah, tier, peserta, dan status selalu berasal dari data supplier/demo—bukan karangan AI.
4. **Satu sistem.** Warna, radius, bayangan, dan spasi diambil dari token; tidak ada nilai acak per halaman.

### Dilarang

- Gradient ungu/biru, glow, glassmorphism, neon.
- Emoji sebagai ikon; gunakan **Lucide React**.
- Animasi tanpa tujuan atau animasi yang menunda aksi.
- Dashboard yang seluruhnya berupa kartu statistik tanpa tabel/daftar kerja.
- Headline generik gaya AI ("Unlock the power...", "Revolutionize...").
- Bayangan tebal, sudut ekstrem, atau warna status di luar token.

---

## 2. Warna

| Token | Nilai | Pemakaian |
|---|---|---|
| `brand` | `#166534` | Tombol utama, tautan aktif, aksen merek |
| `brand-dark` | `#14532D` | Hover tombol utama, judul merek, panel gelap |
| `brand-light` | `#DCFCE7` | Latar badge/panel lembut, state aktif sidebar |
| `brand-accent` | `#059669` | Focus ring, ikon centang, hover border |
| `canvas` | `#F8FAF8` | Latar halaman |
| `surface` | `#FFFFFF` | Kartu, modal, header, sidebar |
| `ink` | `#1F2937` | Teks utama |
| `muted` | `#6B7280` | Teks sekunder, metadata |
| `line` | `#E5E7EB` | Border, pemisah |
| `success` | `#16A34A` | Status berhasil (tona Tailwind green) |
| `warning` | `#D97706` | Status menunggu (tona Tailwind amber) |
| `danger` | `#DC2626` | Status ditolak/error (tona Tailwind red) |

Kelas Tailwind: `bg-brand`, `text-brand-dark`, `bg-brand-light`, `border-line`, `bg-canvas`, `text-ink`, `text-muted`, `text-danger`, dst.

**Aturan:** hijau hanya untuk aksi/identitas/status positif. Jangan memakai hijau untuk peringatan. Warna status memakai keluarga green/amber/red standar Tailwind dengan border + latar lembut, bukan warna solid pekat.

---

## 3. Tipografi

- **Font:** Plus Jakarta Sans (Google Fonts), fallback `ui-sans-serif, system-ui`.
- **Body:** `text-base` (16 px), `leading-relaxed`.
- **Hierarki halaman:** eyebrow `text-xs font-bold uppercase tracking-[0.14em] text-brand`, judul `text-2xl/3xl font-extrabold tracking-tight`, deskripsi `text-sm/base text-muted`.
- **Angka penting:** `font-extrabold tracking-tight`; nominal rupiah tidak dipecah ke baris (`whitespace-nowrap` pada sel tabel).
- **Label form:** `text-sm font-semibold text-ink`; hint/error `text-sm`.
- **Eyebrow landing:** `tracking-[0.16em]`; jangan lebih dari satu gaya eyebrow per halaman.
- **Sentence case** untuk judul dan tombol. Hindari Title Case bahasa Inggris dan huruf kapital semua.

### Format data

- Rupiah memakai `formatRupiah` (`Rp` + NBSP + ribuan titik): `Rp 400.000`. Jangan menulis `Rp400000` atau `IDR`.
- Tanggal memakai `formatDate` / `formatDateTime` (bahasa Indonesia).
- Rentang tier memakai en dash: `400–599 pcs`.
- Jumlah + satuan selalu berdampingan: `500 pcs`, `72 mm`.

---

## 4. Spasi, Radius, Bayangan

| Elemen | Nilai |
|---|---|
| Jarak antar-blok halaman | `space-y-6` (24 px) |
| Padding kartu | `p-5` (mobile), `sm:p-6` |
| Grid halaman | `gap-6`; landing `gap-10`/`gap-12` |
| Radius tombol/input | `rounded-lg` (8 px) |
| Radius kartu/panel | `rounded-xl` (12 px) |
| Radius modal/hero | `rounded-2xl` (16 px) |
| Border | `border border-line` (1 px) |
| Bayangan | Hanya modal/hero: `shadow-2xl` / bayangan hijau sangat halus |

Tinggi target sentuh minimum **44 px** (`min-h-11`, `size-11`).

---

## 5. Layout

### Landing
Header sticky 64 px, maksimum `max-w-6xl`, navigasi anchor hanya desktop (`lg`). Mobile: merek + satu CTA; CTA header disembunyikan di bawah 360 px karena hero sudah punya CTA. Setiap section punya `id` + `scroll-mt-20`.

### Auth
Dua kolom di `lg` (panel merek gelap + form), satu kolom di mobile. Form `max-w-md`.

### App shell
Sidebar tetap 256 px di `lg`; di bawahnya header 64 px + drawer `<dialog>` selebar `w-80 max-w-[90vw]`. Konten `max-w-6xl`, padding `px-4 sm:px-6 lg:px-8`.

### Grid responsif
Selalu tulis `grid-cols-1` sebelum varian `lg:grid-cols-[...]`, dan beri `min-w-0` pada kolom yang memuat tabel/teks panjang. Tanpa itu, kolom implisit mengikuti min-content dan halaman melebar horizontal.

### Tabel
Desktop: tabel penuh di dalam `overflow-x-auto`. Mobile: tabel lebar (`min-w-[440px]`–`[900px]`) tetap berada di scroller internal; halaman tidak boleh ikut melebar. Untuk daftar pesanan, sediakan kartu mobile (`xl:hidden`) sebagai pengganti tabel.

### Dialog
Gunakan `<dialog>` native dengan `showModal()`, `aria-labelledby`, tombol tutup 44 px, footer `flex-col-reverse` di mobile dan `sm:flex-row sm:justify-end`. Backdrop `bg-ink/55`. Escape dan klik backdrop menutup.

---

## 6. Komponen

### Button (`components/ui/Button.tsx`, `buttonStyles.ts`)
- Varian: `primary`, `secondary`, `ghost`, `danger`, `danger-solid`.
- Selalu `min-h-11`, `rounded-lg`, `text-sm font-semibold`, ikon Lucide 16 px.
- Satu aksi utama per area. Aksi destruktif memakai `danger` dan wajib konfirmasi modal.
- Jangan menaruh `hidden`/`inline-flex` yang saling bertabrakan di kelas tombol; gunakan varian `max-*:`.

### Form (`FormFields.tsx`)
- `TextField`, `SelectField`, `TextareaField` dengan label, hint, error, `aria-invalid`, `aria-describedby`.
- Validasi tampil di bawah field dengan ikon `CircleAlert`; error form disimpan di `role="alert"`.
- Placeholder berupa contoh, bukan pengganti label.

### StatusBadge
| Status | Label | Tona |
|---|---|---|
| `draft` | Draft | netral |
| `pending` | Menunggu | warning |
| `pending_approval` | Menunggu Persetujuan | warning |
| `approved` | Disetujui | success |
| `rejected` | Ditolak | danger |
| `needs_revision` | Perlu Revisi | danger |
| `finalized` | Selesai | brand |
| `open` | Aktif | brand |
| `drafted` | Dalam Draft | netral |

Badge selalu memakai ikon + teks; jangan hanya warna.

### Kartu & panel
Kartu kerja memakai `rounded-xl border border-line bg-surface`. Header kartu dipisahkan `border-b border-line`. Kartu statistik boleh ada, tetapi halaman kerja harus tetap punya daftar/tabel.

### EmptyState
Ikon Lucide, judul, penjelasan satu-dua kalimat, dan satu aksi jelas. Jangan memakai ilustrasi dekoratif besar.

### Notifikasi inline
`role="status"` untuk sukses/informasi, `role="alert"` untuk error. Warna: green/amber/red lembut dengan border senada. Notifikasi tidak boleh menjadi satu-satunya tempat informasi penting.

---

## 7. Gerak & Interaksi

- Hanya `.enter-rise` / `.enter-rise-late` di hero landing (0,5 detik, `cubic-bezier(0.22, 1, 0.36, 1)`).
- Transisi hover/focus memakai `transition-colors` singkat.
- `prefers-reduced-motion: reduce` mematikan animasi dan smooth scroll.
- Tidak ada parallax, marquee, confetti, atau animasi angka.
- Loading agent memakai spinner + label "Agent sedang bekerja..." dan hasil akhir tetap dapat dibaca tanpa animasi.

---

## 8. Aksesibilitas

- Skip link "Lewati ke konten utama" di landing dan app shell.
- Focus ring global: 2 px `brand-accent`, offset 2 px; jangan menghapus outline tanpa pengganti.
- Target sentuh ≥ 44 px; ikon dekoratif `aria-hidden="true"`.
- Label form eksplisit; error terhubung via `aria-describedby`.
- Modal/drawer native `<dialog>`; fokus terperangkap oleh browser; tombol tutup punya `aria-label`.
- Status dinamis (`role="status"`, `aria-live="polite"`), error (`role="alert"`).
- Kontras teks utama dan tombol harus tetap terbaca; jangan memakai `text-muted` untuk informasi kritis.
- Bahasa halaman `lang="id"`.

---

## 9. Responsif — Aturan yang Diuji

Diuji dengan Playwright pada lebar **320, 360, 390, dan 1440 px**:

- Tidak ada horizontal scroll halaman di route utama (landing, auth, dashboard, katalog, kebutuhan, procurement, group buying, workspace, persetujuan, riwayat, 404).
- Tabel lebar hanya menggulir di dalam kartunya.
- Drawer mobile dapat dibuka, ditutup via Escape/tombol X, dan menutup saat navigasi.
- Kartu aksi workspace/persetujuan tampil **lebih dulu** di mobile (`order-1`), lalu ringkasan biaya.
- Footer modal menumpuk vertikal dengan aksi utama di atas.
- Di bawah 360 px, CTA header landing disembunyikan; CTA hero tetap tersedia.

---

## 10. Nada Bahasa

- Bahasa Indonesia, langsung, tenang, tanpa jargon pemasaran.
- Sebut harga sebagai "data supplier"/"data simulasi", bukan "harga AI".
- Selalu tegaskan persetujuan manusia: "Semua peserta harus menyetujui sebelum pesanan dapat difinalisasi."
- Hindari kata "revolusioner", "super cerdas", "tanpa batas".
- Tombol memakai kata kerja: "Setujui Draft", "Tolak Draft", "Finalisasi Pesanan", "Jalankan Agent".

---

## 11. Catatan Phase Berikutnya

- Phase 3: warna/komponen tetap; tambahkan state loading/error dari API tanpa mengubah token.
- Phase 5–7: status dan harga berasal dari backend; badge yang sama dipakai untuk data nyata.
- Jika tier >599 atau kebijakan harga baru diputuskan, tambahkan aturan tampilan di sini sebelum implementasi.

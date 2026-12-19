# Implementation Plan — BelanjaBareng AI

**Status:** Phase 2 selesai (UI/UX & frontend dengan dummy data) — menunggu persetujuan untuk Phase 3  
**Tanggal:** 19 Desember 2026  
**Referensi:** `PRD.md`  
**Dokumen terkait:** `docs/architecture.md`  
**Catatan:** Penggunaan dan reinstall skill UI UX Pro Max dilewati atas permintaan pemilik proyek; Phase 2 mengikuti design direction PRD.

---

## 1. Hasil Pemeriksaan Lingkungan

### 1.1 Direktori kerja

| Item | Hasil |
|---|---|
| Lokasi | `D:\Website IPB` |
| Isi direktori | Hanya `PRD.md` |
| Proyek React/Vite yang sudah ada | Tidak ada |
| Git repository | Belum ada |
| Risiko menimpa proyek | Tidak ada |

Direktori aman untuk memulai proyek baru. Tidak ada file yang akan ditimpa.

### 1.2 Tool yang tersedia

| Tool | Versi | Status |
|---|---|---|
| Node.js | v26.5.0 | Siap |
| npm | 11.17.0 | Siap (sesuai PRD, bukan pnpm/yarn) |
| Python | 3.14.7 | Siap (dibutuhkan skill UI UX Pro Max) |
| OS | Windows | Siap |

### 1.3 Skill UI UX Pro Max

| Item | Hasil |
|---|---|
| Lokasi | `C:\Users\ACER\.agents\skills\ui-ux-pro-max` |
| File utama | `SKILL.md` tersedia dan sudah dibaca |
| Folder `scripts/` | **Kosong** — `search.py` tidak ada |
| Folder `data/` | **Kosong** |
| Folder `references/` | **Kosong** |
| Status | **Terpasang tidak lengkap** |

**Dampak:** panduan prioritas di `SKILL.md` masih bisa dipakai, tetapi fitur pencarian design system, palet, font, UX rules, dan stack guidelines tidak dapat dijalankan. PRD mewajibkan skill ini benar-benar digunakan, bukan hanya disebut.

**Sumber resmi yang terverifikasi:** `nextlevelbuilder/ui-ux-pro-max-skill@ui-ux-pro-max` (522.5K installs di skills.sh).

**Perbaikan yang diusulkan (butuh persetujuan):**

```bash
npx skills add nextlevelbuilder/ui-ux-pro-max-skill@ui-ux-pro-max -g -y
```

Perintah ini mengunduh ulang skill secara global dan melengkapi folder yang kosong. Jika tidak diizinkan, Phase 2 memakai panduan `SKILL.md` + design direction dari PRD sebagai fallback, dengan catatan bahwa rekomendasi berbasis database skill tidak tersedia.

### 1.4 Ponytail

| Item | Hasil |
|---|---|
| Cara terpasang | Plugin OpenCode `@dietrichgebert/ponytail` di `C:\Users\ACER\.config\opencode\opencode.json` |
| Status | Aktif, level **full** |
| Dokumentasi | `README.md` dan `SKILL.md` sudah dibaca |
| Skill yang tersedia | `ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt`, `ponytail-gain`, `ponytail-help`, `ponytail-task-to-pr` |

**Cara pakai dalam proyek ini:**

- Prinsip: kode paling sedikit yang benar-benar menyelesaikan tugas; tanpa abstraksi atau dependency yang belum dibutuhkan.
- Validasi, keamanan, error handling, dan aksesibilitas tidak boleh dipotong.
- Setelah setiap phase: jalankan `/ponytail-review` untuk memeriksa bug, keamanan, beban, test, dan kode berlebih.
- Batasan yang sengaja diambil ditandai komentar `shortcut: <batas>, <kapan ditingkatkan>`.

### 1.5 Dokumentasi library yang sudah dicek

| Library | Versi terbaru (19 Des 2026) | Catatan penting untuk Phase 1 |
|---|---|---|
| React | 19.3.1 | Dipakai dengan Vite + TypeScript |
| Vite | 8.4.4 | Node 26 kompatibel |
| Tailwind CSS | 4.3.5 | Gunakan `@tailwindcss/vite` + `@import "tailwindcss";` — **bukan** setup PostCSS lama |
| React Router | 8.5.5 | Install `react-router`, **bukan** `react-router-dom` (dihapus di v8). API DOM dari `react-router/dom` |
| Lucide React | 1.94.0 | Ikon SVG, sesuai PRD |
| Express | 5.3.0 | Async error handling sudah bawaan |
| Supabase JS | 2.120.1 | Auth + query database |
| Google Gen AI SDK | 3.12.0 | `@google/genai`, mendukung function calling |
| Gemini API | — | Free tier tersedia; model aktual harus diverifikasi dengan API key saat Phase 6. Contoh dokumentasi memakai `gemini-3.8-flash`, bukan jaminan untuk akun kita |

---

## 2. Ruang Lingkup MVP

### 2.1 Yang dibangun (Must Have)

1. Landing page.
2. Login dan register.
3. Dashboard UMKM.
4. Product catalog.
5. Submit purchase needs.
6. Database Supabase.
7. Backend API Express.
8. AI Agent dengan tool calling.
9. Product matching.
10. Group order calculation.
11. Supplier price comparison.
12. Draft order.
13. Human approval.
14. Order history.

### 2.2 Yang tidak dibangun

Payment gateway, pembayaran otomatis, pengiriman, tracking logistik, negosiasi supplier nyata, integrasi marketplace, aplikasi mobile, akuntansi, analisis bisnis kompleks, multi-agent system.

### 2.3 Batasan biaya

- Rp0. Hanya free tier.
- Tanpa kartu pembayaran.
- Tanpa upgrade otomatis.
- API key hanya di environment variable server.
- Supplier dan harga memakai data dummy yang disimpan di database.

---

## 3. Keputusan Teknis

| Area | Keputusan | Alasan |
|---|---|---|
| Frontend | React 19 + Vite + TypeScript | Sesuai PRD |
| Styling | Tailwind CSS v4 + `@tailwindcss/vite` | Setup resmi Tailwind untuk Vite; tanpa `tailwind.config.js` wajib |
| Routing | React Router v8 (`react-router`) | Versi terbaru; `react-router-dom` sudah tidak ada |
| Ikon | Lucide React | Sesuai PRD |
| Font | Plus Jakarta Sans via Google Fonts | Gratis, tanpa dependency tambahan |
| Backend | Express 5 + TypeScript | Sesuai PRD; Express 5 menangani error async |
| Validasi | Zod | Validasi server-side yang jelas dan TypeScript-friendly |
| Database | Supabase PostgreSQL + RLS | Sesuai PRD |
| Auth | Supabase Auth email/password | Sesuai PRD |
| AI | Gemini API via `@google/genai` | Free tier; tool calling didukung |
| HTTP client | `fetch` bawaan | Tidak perlu axios |
| State management | React Context + hooks | MVP tidak butuh Redux/Zustand |
| Data fetching | Service layer + `fetch` | Cukup; tanpa React Query |
| ORM | Tidak ada | Supabase client sudah cukup |
| Monorepo tool | Tidak ada | Dua folder (`client`, `server`) dijalankan terpisah |

Catatan: `concurrently`, `dotenv`, dan UI kit tidak dipakai. Node 26 mendukung `--env-file`; Tailwind + komponen sendiri sesuai identitas visual PRD.

---

## 4. Struktur Folder Rencana

```text
D:\Website IPB\
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── ui/          # Button, Input, Badge, Table, Modal, dll.
│   │   │   ├── layout/      # Sidebar, Topbar, AppLayout, PublicLayout
│   │   │   └── shared/      # StatusBadge, PageHeader, EmptyState, dll.
│   │   ├── pages/
│   │   │   ├── LandingPage/
│   │   │   ├── Auth/
│   │   │   ├── Dashboard/
│   │   │   ├── Products/
│   │   │   ├── Needs/
│   │   │   ├── Procurement/
│   │   │   ├── GroupBuying/
│   │   │   ├── Approval/
│   │   │   └── Orders/
│   │   ├── hooks/
│   │   ├── services/        # auth, products, needs, orders, agent
│   │   ├── types/
│   │   ├── utils/
│   │   ├── routes/
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/          # env, supabase clients
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/        # business logic, pricing, approvals
│   │   ├── middleware/      # auth, error handler, validation
│   │   ├── agents/          # Gemini agent loop
│   │   ├── tools/           # tool implementations
│   │   ├── types/
│   │   └── index.ts
│   └── package.json
├── docs/
│   ├── architecture.md
│   ├── database-schema.md   # dibuat pada Phase 3
│   └── api-documentation.md # dibuat pada Phase 4
├── design-system/           # dibuat pada Phase 2 (hasil ui-ux-pro-max)
├── .gitignore
├── README.md
├── implementation-plan.md
└── PRD.md
```

---

## 5. Dependency dan Konfigurasi

### 5.1 Frontend (`client`)

Dependencies:

- `react`, `react-dom`
- `react-router`
- `lucide-react`

Dev dependencies:

- `vite`, `@vitejs/plugin-react`
- `typescript`, `@types/react`, `@types/react-dom`
- `tailwindcss`, `@tailwindcss/vite`
- `eslint` + konfigurasi bawaan template Vite

Konfigurasi penting:

- `vite.config.ts`: plugin `react()` dan `tailwindcss()`.
- `src/index.css`: `@import "tailwindcss";` + design tokens (Phase 2).
- `index.html`: meta viewport, judul, preconnect Google Fonts.
- `.env` frontend hanya berisi nilai publik: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

### 5.2 Backend (`server`)

Dependencies:

- `express`
- `@supabase/supabase-js`
- `@google/genai`
- `zod`
- `cors`

Dev dependencies:

- `typescript`, `tsx`
- `@types/express`, `@types/cors`, `@types/node`

Konfigurasi penting:

- `tsconfig.json` untuk Node.
- Script: `dev` memakai `tsx watch`, `build` memakai `tsc`.
- `server/.env` menyimpan seluruh secret. Tidak pernah di-commit.
- `PORT` default 3000.
- CORS hanya mengizinkan origin frontend.

### 5.3 Environment variables

| Variable | Lokasi | Sifat | Fungsi |
|---|---|---|---|
| `VITE_SUPABASE_URL` | `client/.env` | Publik | URL project Supabase |
| `VITE_SUPABASE_ANON_KEY` | `client/.env` | Publik | Anon key untuk auth |
| `SUPABASE_URL` | `server/.env` | Server | URL project Supabase |
| `SUPABASE_ANON_KEY` | `server/.env` | Server | Verifikasi token / client user-scoped |
| `SUPABASE_SERVICE_ROLE_KEY` | `server/.env` | **Rahasia** | Operasi backend terbatas (agent, profil, finalisasi) |
| `GEMINI_API_KEY` | `server/.env` | **Rahasia** | Gemini API |
| `GEMINI_MODEL` | `server/.env` | Server | Model yang sudah diverifikasi tersedia |
| `PORT` | `server/.env` | Server | Port API |
| `CLIENT_ORIGIN` | `server/.env` | Server | Origin frontend untuk CORS |

File `.env.example` dibuat dengan nilai placeholder. `.env` masuk `.gitignore`.

---

## 6. Rencana Pengerjaan per Phase

### Phase 1 — Environment Setup

**Pekerjaan:**

1. Buat `client` dengan Vite + React + TypeScript (npm).
2. Install Tailwind CSS v4 + `@tailwindcss/vite`; konfigurasi sesuai dokumentasi resmi.
3. Install React Router dan Lucide React.
4. Rapikan ESLint dari template Vite.
5. Buat `server` Express + TypeScript, endpoint `GET /api/health`.
6. Buat struktur folder sesuai rencana.
7. Buat halaman uji Tailwind sederhana.
8. Jalankan frontend dan backend; periksa error console.

**Verifikasi:**

- `http://localhost:5173` menampilkan halaman uji dengan styling Tailwind.
- `http://localhost:3000/api/health` mengembalikan JSON sukses.
- `npm run build` frontend berhasil.
- Tidak ada error TypeScript/ESLint.

**Output:** frontend berjalan, Tailwind terbukti berfungsi, backend awal berjalan, struktur folder tersedia.

### Phase 2 — UI/UX Design & Frontend

**Pekerjaan (urutan PRD):**

1. Design system: jalankan `ui-ux-pro-max` setelah diperbaiki, lalu tulis `design-system/belanjabareng-ai/MASTER.md`. Palet dan font PRD menjadi sumber utama; hasil skill melengkapi layout, spacing, komponen, dan UX.
2. Landing page.
3. Dashboard layout, sidebar, navigation.
4. Dashboard.
5. Product catalog.
6. Submit needs.
7. AI Procurement (dengan data dummy proses agent).
8. Group Buying.
9. Approval.
10. Order History.
11. Login dan Register.

Semua halaman memakai dummy data dulu. Responsive desktop + mobile. Ikon Lucide, bukan emoji. Setiap halaman diperiksa di browser.

**Verifikasi:** seluruh route dapat dibuka, navigasi berfungsi, tidak ada horizontal scroll di mobile, loading/empty/error state dasar tersedia.

**Output:** seluruh halaman utama selesai dengan dummy data.

**Status Phase 2: selesai (19 Desember 2026).** Skill `ui-ux-pro-max` dilewati atas permintaan pemilik proyek; design system ditulis manual dari design direction PRD di `design-system/belanjabareng-ai/MASTER.md`. Yang tersedia: landing, login/register, dashboard, katalog + modal tier, ajukan kebutuhan, AI Procurement (simulasi agent), group buying + workspace, persetujuan + detail, riwayat pesanan, dan halaman 404. Data demo disimpan di `localStorage` (`belanjabareng-demo-v1`) dengan 3 akun UMKM (password `demo1234`). Verifikasi: `npm run lint`, `npm run build`, `npm run test:pricing`, alur desktop Playwright 1440 px, alur mobile Playwright 390 px, dan pemeriksaan overflow 320/360 px — semuanya lulus tanpa error console.

### Phase 3 — Database Setup

**Pekerjaan:**

1. Buat project Supabase free tier.
2. Jalankan migration tabel + foreign key + constraint (detail di `docs/architecture.md`).
3. Aktifkan RLS dan policy.
4. Seed data: 3 UMKM demo, produk, supplier, harga bertingkat, kebutuhan demo.
5. Uji query dan policy.

**Verifikasi:** query produk, kebutuhan, group order, approval berhasil; user tidak bisa membaca data UMKM lain; seed sesuai skenario demo (total 500 gelas).

**Output:** database berjalan dengan data dummy.

### Phase 4 — Backend Development

**Pekerjaan:**

1. Konfigurasi Supabase client (user-scoped + service role).
2. Middleware autentikasi JWT.
3. Validasi input dengan Zod.
4. Endpoint produk, kebutuhan, group order, approval, finalisasi.
5. Endpoint profil setelah register.
6. Error handler dan format error konsisten.

**Verifikasi:** setiap endpoint diuji dengan request valid dan tidak valid; approval dari non-peserta ditolak; finalisasi dengan approval belum lengkap ditolak.

**Output:** API berjalan dan terhubung database.

### Phase 5 — Frontend & Backend Integration

**Pekerjaan:** ganti dummy data dengan API; simpan kebutuhan; dashboard memakai data aktual; group order dan riwayat dari database; status approval dari backend; tambahkan loading/empty/error state.

**Verifikasi:** alur bisnis tanpa AI berjalan penuh: register → login → lihat produk → submit kebutuhan → lihat kebutuhan.

**Output:** aplikasi memiliki alur bisnis nyata tanpa AI.

### Phase 6 — AI Agent Integration

**Pekerjaan:**

1. Verifikasi API key dan model Gemini yang tersedia.
2. Konfigurasi agent di backend.
3. Implementasikan 6 tools sesuai PRD.
4. Loop tool calling dengan batas langkah.
5. Product matching deterministik di backend.
6. Perhitungan group order dan perbandingan harga dari database.
7. Pembuatan draft.
8. Tampilkan ringkasan aktivitas agent di frontend (bukan chain-of-thought).

**Verifikasi:** agent mengambil kebutuhan 3 UMKM, mencocokkan spesifikasi, menghitung 500 unit, memilih harga Rp800, membuat draft Rp400.000; agent tidak mengarang harga; batas langkah bekerja.

**Output:** agent menyelesaikan alur pengadaan dan menghasilkan draft.

### Phase 7 — Human Approval

**Pekerjaan:** tampilan detail approval; approve; reject dengan alasan; simpan status; validasi seluruh persetujuan; finalisasi lewat backend; alur draft baru setelah penolakan.

**Verifikasi:** 2 dari 3 approve → finalisasi ditolak; semua approve → finalisasi berhasil; reject → draft tidak dapat difinalisasi dan alasan tampil.

**Output:** human-in-the-loop berjalan.

### Phase 8 — Testing & Refinement

**Pekerjaan:** uji seluruh alur PRD; cek console/API error, responsive, loading/empty/error state, validasi form, keamanan, performa dasar. Jalankan `/ponytail-review`, perbaiki temuan, lalu ulangi test.

**Output:** laporan test + perbaikan.

### Phase 9 — Deployment

**Pekerjaan:** pilih layanan free tier tanpa kartu; deploy frontend, backend, database production; atur env; uji dari URL publik; siapkan akun demo dan skenario demo.

**Output:** website publik dapat diakses juri dan alur demo berjalan.

---

## 7. Design Direction (ringkasan dari PRD)

| Elemen | Nilai |
|---|---|
| Primary | Forest Green `#166534` |
| Primary Dark | Deep Green `#14532D` |
| Primary Light | Soft Green `#DCFCE7` |
| Secondary | Emerald `#059669` |
| Background | Off White `#F8FAF8` |
| Surface | White `#FFFFFF` |
| Main Text | Charcoal `#1F2937` |
| Secondary Text | Gray `#6B7280` |
| Border | Light Gray `#E5E7EB` |
| Success / Warning / Danger | `#16A34A` / `#D97706` / `#DC2626` |
| Font | Plus Jakarta Sans |
| Ikon | Lucide React |

Aturan: modern minimalist + SaaS dashboard, whitespace cukup, hierarki jelas, border tipis, shadow halus, radius konsisten, tabel untuk data, badge status. Dilarang: gradient ungu/biru, glow, glassmorphism, neon, animasi tanpa tujuan, emoji sebagai ikon, dashboard serba card.

---

## 8. Aturan Bisnis dan Status

### 8.1 Harga bertingkat (data simulasi)

| Total quantity | Harga per unit |
|---|---:|
| 100–199 | Rp1.000 |
| 200–399 | Rp900 |
| 400–599 | Rp800 |

Total 500 unit → Rp800/unit → Rp400.000. Pembagian: jumlah masing-masing UMKM × Rp800.

Jika total di bawah minimum pembelian, tampilkan alternatif; jangan paksa draft. Tier di atas 599 perlu diputuskan pada Phase 3 (lihat bagian 10).

### 8.2 Status group order

`draft` → `pending_approval` → `approved` → `finalized`

Jika ada penolakan: `pending_approval` → `rejected` → `needs_revision` → draft baru `pending_approval`.

Status per UMKM di tabel `approvals`: `pending`, `approved`, `rejected`.

Finalisasi hanya boleh jika semua approval `approved`, tidak ada `pending`/`rejected`, dan divalidasi ulang di backend.

---

## 9. Kriteria Selesai (MVP)

- Seluruh halaman utama tersedia, navigasi berjalan, responsive, UI konsisten.
- Tidak ada tombol utama yang tidak berfungsi.
- Data tersimpan dan terbaca dari database; API berjalan; validasi dan hak akses bekerja.
- AI Agent memanggil tools, memakai data aktual, membuat draft, dan menampilkan ringkasan tindakan.
- Approval tersimpan; finalisasi ditolak jika belum lengkap; penolakan ditangani.
- Website dapat diakses publik dengan akun demo dan skenario demo yang berjalan.

---

## 10. Risiko dan Keputusan yang Perlu Persetujuan

| # | Hal | Rekomendasi | Dampak jika tidak diputuskan |
|---|---|---|---|
| 1 | Skill `ui-ux-pro-max` tidak lengkap | Setujui reinstall dari `nextlevelbuilder/ui-ux-pro-max-skill@ui-ux-pro-max` | Phase 2 memakai fallback manual; fitur pencarian skill tidak tersedia |
| 2 | Project Supabase dan API key | Anda membuat project free tier, lalu mengisi `server/.env` dan `client/.env` | Phase 3 tidak bisa dimulai |
| 3 | Gemini API key dan model | Anda membuat API key gratis; model diverifikasi saat Phase 6 | Phase 6 tidak bisa dimulai |
| 4 | Cakupan admin | MVP: seed data + halaman admin minimal (produk, supplier, harga) hanya jika waktu cukup | Hak akses admin di PRD 5.2 tidak terpenuhi penuh |
| 5 | Email confirmation Supabase | Nonaktifkan untuk akun demo agar register langsung dapat sesi | Register demo terhambat verifikasi email |
| 6 | Gambar produk | Gunakan gambar lokal/netral di `client/public/products/` | Catalog terlihat kosong |
| 7 | Tier harga di atas 599 unit | Putuskan saat Phase 3: tambah tier atau tampilkan "hubungi supplier" | Perhitungan di luar demo tidak terdefinisi |
| 8 | Streaming aktivitas agent | MVP: response sinkron berisi daftar langkah, frontend menampilkannya berurutan | Demo tidak melihat progres real-time; bisa ditingkatkan ke SSE |
| 9 | Provider deployment | Diputuskan Phase 9 setelah cek free tier tanpa kartu | Deployment bisa terhambat |
| 10 | Git | Inisialisasi `git init` pada Phase 1 untuk keamanan riwayat | Tidak ada riwayat perubahan |

Catatan teknis: status `finalized` ditambahkan di luar daftar status PRD (Draft, Pending Approval, Approved, Rejected, Needs Revision) agar riwayat pesanan punya status final yang jelas. Alternatifnya, `approved` dipakai sebagai status final.

---

## 11. Yang Perlu Anda Siapkan

1. **Persetujuan Phase 3.** Tidak ada kode database yang ditulis sebelum Anda setuju.
2. **Akun Supabase gratis** dan satu project baru:
   - URL project.
   - Anon key.
   - Service role key (rahasia; hanya untuk `server/.env`).
3. **Google AI Studio API key gratis** untuk Gemini.
4. **Keputusan cakupan admin** (lihat tabel risiko di atas).
5. **Gambar produk** (opsional). Jika tidak ada, ilustrasi SVG lokal yang sekarang dipakai.
6. **Kesiapan menjalankan dua terminal** (client dan server).

Jangan mengirim API key melalui chat. Nanti saya buatkan `.env.example`, lalu Anda mengisi file `.env` sendiri.

---

## 12. Langkah Berikutnya

Phase 1 dan Phase 2 sudah selesai dan dilaporkan. Langkah berikutnya:

1. Tunggu persetujuan Anda untuk memulai Phase 3 (database Supabase).
2. Setelah disetujui: buat project Supabase free tier, jalankan migration tabel + RLS, lalu seed data demo.
3. Laporkan hasil Phase 3 dan berhenti sebelum Phase 4.

Panduan visual Phase 2 ada di `design-system/belanjabareng-ai/MASTER.md`. Cara menjalankan aplikasi, akun demo, dan skenario uji ada di `README.md`.

# Himpun

Himpun adalah aplikasi web yang membantu UMKM menggabungkan kebutuhan pembelian menjadi group order kolektif, membandingkan harga supplier bertingkat, dan menyiapkan draft pesanan dengan **AI Procurement Agent** berbasis Google Gemini. Setiap draft tetap harus melalui persetujuan manusia (human-in-the-loop) sebelum difinalisasi.

Repositori ini berisi frontend React, backend Express, migration dan seed Supabase, serta pengujian otomatis untuk perhitungan harga, alur persetujuan berversi, finalisasi transaksional, undangan UMKM, dan AI Agent.

## Key Features

- **Manajemen kebutuhan pembelian UMKM** -- pengajuan kebutuhan produk dengan jumlah, catatan opsional, dan snapshot spesifikasi; kebutuhan ditampilkan beserta statusnya dan terhubung ke draft saat diproses Agent.
- **Katalog dan harga tier supplier** -- katalog read-only berisi 8 produk kemasan simulasi dan 3 supplier fiktif dengan harga bertingkat. Detail produk menampilkan perbandingan tier harga tiap supplier.
- **AI Procurement Agent (draft-only)** -- `POST /api/agent/run` menjalankan Gemini melalui `@google/genai` dengan lima tool server-side: `get_business_needs`, `find_matching_products`, `compare_supplier_prices`, `calculate_group_order`, dan `create_order_draft`. Semua angka, supplier, dan status dihitung backend dari database. Agent hanya dapat membuat draft berstatus `pending_approval`; Agent tidak dapat menyetujui, merevisi, atau memfinalisasi pesanan. Batas: 8 tool call, timeout total 60 detik, lock satu run aktif per pengguna, dan rate limit 10 run per menit per pengguna (disimpan di memori proses).
- **Group Buying dan perhitungan biaya** -- workspace group order per UMKM; tier harga, total, dan alokasi biaya setiap peserta selalu dihitung ulang di backend.
- **Persetujuan berversi (human-in-the-loop)** -- setiap peserta dapat menyetujui atau menolak draft dengan alasan wajib 1--500 karakter. Penolakan mengubah status order menjadi `rejected` dan memblokir finalisasi. Revisi draft menaikkan `draft_version`, menghitung ulang harga, mempertahankan approval lama untuk audit, dan membuat approval `pending` baru untuk semua peserta. Order menjadi `approved` setelah seluruh peserta versi terbaru menyetujui.
- **Finalisasi transaksional** -- RPC `finalize_group_order` memvalidasi status dan kelengkapan approval; finalisasi hanya dapat dilakukan setelah semua peserta versi terbaru `approved`. Finalisasi berulang ditolak. Halaman **Riwayat Pesanan** menampilkan order `finalized` dengan pencarian nomor order/nama produk.
- **Undangan UMKM manual** -- peserta aktif dapat mengundang UMKM terdaftar lewat email atau tautan sekali pakai (`/invite/:token`, berlaku 72 jam; database hanya menyimpan hash SHA-256 token). Target dapat menolak dengan alasan opsional tanpa mengubah draft, atau menerima dengan jumlah kebutuhan > 0. Penerimaan menghitung ulang tier/harga/pembagian, menaikkan `draft_version`, dan membuat approval `pending` baru untuk semua peserta. Undangan `pending` tidak memberi akses ke workspace draft.
- **Autentikasi dan keamanan** -- Supabase Auth email/password, profil UMKM wajib lengkap sebelum mengakses endpoint bisnis, RLS pada tabel Supabase, dan pengecekan kepemilikan/peserta di backend. Tidak ada payment gateway, pengiriman ke supplier, atau integrasi eksternal selain Gemini.
- **UI responsif** -- landing page, dashboard, katalog, kebutuhan, AI Procurement, group buying, persetujuan, undangan, dan riwayat pesanan. Navigasi mobile memakai drawer; transisi halaman memakai Lenis + GSAP dan menghormati `prefers-reduced-motion`.

## Tech Stack

| Kategori | Teknologi | Keterangan |
|---|---|---|
| Frontend | React 19.3.1, React Router 8.5.5, TypeScript ~6.0.3, Vite 8.4.3, Tailwind CSS 4.3.5, Lucide React 1.94.0, GSAP 3.15.1, Lenis 1.3.32, `@supabase/supabase-js` 2.121.0 | Aplikasi SPA di folder `client/`; konfigurasi rewrite SPA Vercel tersedia di `client/vercel.json` |
| Backend | Node.js, Express 5.3.0, TypeScript ^7.1.2, `tsx` 4.23.16, Zod 4.6.7, `cors` 2.8.6, `@supabase/supabase-js` 2.121.0 | REST API di folder `server/` |
| AI | `@google/genai` 3.12.0 | Google Gemini dengan function calling untuk lima tool procurement server-side |
| Database dan Auth | Supabase (PostgreSQL, Auth, Row Level Security, RPC) | Skema, RLS, dan fungsi database ada di `supabase/migrations/`; data demo di `supabase/seed.sql` |
| Pengujian dan tooling | ESLint 10.17.0, Node test runner via `tsx`, `@electric-sql/pglite` 0.6.4 | PGlite dipakai untuk pengujian database lokal (Phase 7--8); Gemini live tidak dipanggil oleh test otomatis |

## System Prerequisites

| Kebutuhan | Detail |
|---|---|
| Node.js | 22 LTS terbaru atau lebih baru (Vite 8 mensyaratkan `^20.19.0 \|\| >=22.12.0`; proyek diuji pada Node 26.5.0) |
| npm | npm bawaan Node.js. Tidak ada `package.json` di root; instalasi dilakukan terpisah di `client/` dan `server/` |
| Git | Untuk clone repositori |
| Project Supabase | Project Supabase dengan akses SQL Editor untuk menjalankan 4 migration dan seed; Supabase Auth email/password aktif |
| Google AI Studio | `GEMINI_API_KEY` dan nama model (`GEMINI_MODEL`) yang tersedia untuk key tersebut, serta koneksi internet |
| Browser | Browser modern (Chrome, Edge, Firefox, atau Safari) |
| Port lokal | Port `3000` (backend) dan `5173` (frontend) tersedia |

## Environment Variables

Salin `server/.env.example` menjadi `server/.env` dan `client/.env.example` menjadi `client/.env`, lalu isi nilainya secara lokal. File `.env` tidak boleh di-commit; `.gitignore` mengabaikan `.env` dan `.env.*` kecuali `.env.example`.

### `server/.env`

| Nama Variabel | Wajib/Opsional | Keterangan | Contoh Format Aman |
|---|---|---|---|
| `PORT` | Opsional | Port HTTP server Express; default `3000` | `3000` |
| `CLIENT_ORIGIN` | Opsional | Origin frontend yang diizinkan CORS; default `http://localhost:5173`. Samakan dengan URL frontend yang dipakai | `http://localhost:5173` |
| `SUPABASE_URL` | Wajib | URL project Supabase | `https://<project-ref>.supabase.co` |
| `SUPABASE_ANON_KEY` | Wajib* | Anon/publishable key untuk verifikasi JWT dan client ber-RLS. Wajib salah satu dari `SUPABASE_ANON_KEY` atau `SUPABASE_PUBLISHABLE_KEY` | `<supabase-anon-key>` |
| `SUPABASE_PUBLISHABLE_KEY` | Opsional (alternatif) | Alternatif nama baru untuk anon key; dipakai bila `SUPABASE_ANON_KEY` kosong | `<supabase-publishable-key>` |
| `SUPABASE_SERVICE_ROLE_KEY` | Wajib | Secret server-only untuk operasi admin/penulisan setelah pengecekan otorisasi | `<supabase-service-role-key>` |
| `GEMINI_API_KEY` | Wajib | API key Google AI Studio untuk `@google/genai`; dibaca backend saat startup | `<google-ai-studio-api-key>` |
| `GEMINI_MODEL` | Wajib | Nama model Gemini yang tersedia untuk API key tersebut; perubahan model memerlukan restart backend | `gemini-<versi>-<varian>` |

### `client/.env`

| Nama Variabel | Wajib/Opsional | Keterangan | Contoh Format Aman |
|---|---|---|---|
| `VITE_API_URL` | Opsional (disarankan diisi) | Base URL backend Express; kode frontend memakai default `http://localhost:3000` jika kosong | `http://localhost:3000` |
| `VITE_SUPABASE_URL` | Wajib | URL project Supabase untuk Supabase Auth di browser | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Wajib | Anon/publishable key Supabase untuk Auth di browser; akses data dibatasi RLS | `<supabase-anon-key>` |

> **Peringatan keamanan:** `SUPABASE_SERVICE_ROLE_KEY` dan `GEMINI_API_KEY` hanya boleh berada di `server/.env` (atau secret manager backend saat deployment). Jangan pernah menaruhnya di `client/.env`, jangan memberi prefix `VITE_` (semua variabel `VITE_*` ikut dibundel ke browser), jangan mengirimkannya ke respons/log, dan jangan pernah meng-commit file `.env`. Frontend hanya memakai URL dan anon/publishable key Supabase; seluruh operasi bisnis dan panggilan Gemini melewati backend.

## Getting Started

### 1. Clone repositori

```bash
git clone https://github.com/KomangRifaCahyaWibawa/belanjabarang-ai.git
cd belanjabarang-ai
```

### 2. Siapkan Supabase

Buat project Supabase, buka **SQL Editor**, lalu jalankan isi file berikut satu per satu sesuai urutan:

1. `supabase/migrations/20261221000001_himpun_schema.sql`
2. `supabase/migrations/20261223000001_phase7_approval_loop.sql`
3. `supabase/migrations/20261224000001_phase7_review_fixes.sql`
4. `supabase/migrations/20261225000001_phase8_manual_invitations.sql`
5. `supabase/seed.sql`

Catatan:

- Migration pertama dijalankan sekali pada project baru, lalu ikuti migration berikutnya sesuai urutan sebelum menjalankan `seed.sql`.
- `seed.sql` aman dijalankan ulang untuk mengembalikan baris seed (termasuk `GO-2026-002` ke `pending_approval`, `draft_version = 1`, dan approval Kopi Senja `pending`). Seed tidak menghapus akun, kebutuhan, draft, atau undangan tambahan buatan pengguna; untuk reset total, buat ulang project atau bersihkan data tambahan secara manual.
- Akun demo dari seed sudah berstatus email terkonfirmasi. Untuk registrasi akun baru, sesuaikan pengaturan Supabase Auth (misalnya kebijakan konfirmasi email) agar alur daftar dan masuk berjalan.

### 3. Konfigurasi environment

Ambil `Project URL`, anon/publishable key, dan service role key dari project Supabase. Salin `server/.env.example` ke `server/.env`, salin `client/.env.example` ke `client/.env`, lalu isi seluruh variabel wajib sesuai tabel **Environment Variables**. Pastikan `CLIENT_ORIGIN` di `server/.env` sama dengan origin frontend (default `http://localhost:5173`).

### 4. Jalankan backend (Terminal 1)

Dari root repositori:

```bash
cd server
npm install
npm run dev
```

Backend berjalan di `http://localhost:3000`. Cek kesehatan layanan di `http://localhost:3000/api/health`; respons yang diharapkan: `{"status":"ok","service":"belanjabareng-api"}`.

### 5. Jalankan frontend (Terminal 2)

Dari root repositori:

```bash
cd client
npm install
npm run dev
```

| Layanan | URL | Keterangan |
|---|---|---|
| Frontend | `http://localhost:5173` | Vite dev server |
| Backend | `http://localhost:3000` | Express API |
| Health check | `http://localhost:3000/api/health` | Status layanan backend |

### 6. Build, lint, dan test

Jalankan perintah berikut secara terpisah. Backend:

```bash
cd server
npm run build
npm test
```

Frontend:

```bash
cd client
npm run lint
npm run test:pricing
npm run build
```

- `npm test` di server menjalankan test pricing, Phase 6, Phase 7, dan Phase 8 menggunakan Node test runner + PGlite lokal; test ini tidak memanggil Gemini live.
- `npm run test:pricing` di client menjalankan asersi perhitungan tier, pembagian biaya, dan skenario demo.
- Setelah build, `npm start` di `server/` menjalankan `dist/index.js`; `npm run preview` di `client/` menyajikan hasil build frontend.

## Usage Example

Berikut alur uji asap (smoke test) end-to-end untuk penilai menggunakan data seed. Gunakan database bersih hasil migration dan seed, lalu siapkan dua jendela browser (normal dan incognito) untuk skenario multi-akun.

### 1. Login dan Dashboard

1. Buka `http://localhost:5173`, lalu masuk sebagai Kopi Senja: `kopi.senja@demo.local` / `demo1234` (halaman login juga menyediakan tombol masuk cepat untuk tiga akun demo).
2. Dashboard menampilkan ringkasan kebutuhan aktif, group order, persetujuan menunggu, dan total belanja selesai. Menu samping berisi **Dashboard**, **Katalog Produk**, **Ajukan Kebutuhan**, **AI Procurement**, **Group Buying**, **Persetujuan**, **Undangan**, dan **Riwayat Pesanan**.

### 2. Katalog Produk dan Ajukan Kebutuhan

1. Buka **Katalog Produk**: 8 produk seed tampil. Buka detail produk untuk melihat tabel harga tier supplier.
2. Buka **Ajukan Kebutuhan** (atau tombol **Ajukan Kebutuhan** pada produk di katalog), pilih misalnya **Paper Bag Kraft Sedang**, isi jumlah `75`, tambahkan catatan opsional, lalu klik **Kirim Kebutuhan**.
3. Kebutuhan baru tampil di daftar kebutuhan UMKM dengan status Aktif dan tetap ada setelah halaman di-reload.

### 3. AI Procurement Agent (draft-only)

1. Buka **AI Procurement**, pilih produk target **Gelas Plastik PET 16 oz**, gunakan salah satu contoh instruksi (misalnya "Bandingkan supplier, lalu siapkan draft group order untuk produk ini."), lalu klik **Jalankan Agent**.
2. Pada database seed bersih, tiga kebutuhan aktif (`100 + 150 + 250 = 500 pcs`) digabungkan. Backend memilih **CV Kemasan Nusantara** pada tier 400--599 pcs dengan harga `Rp800/pcs`, total `Rp400.000`. Hasilnya adalah draft baru (umumnya `GO-2026-003`) berstatus **`pending_approval`** dengan approval `pending` untuk semua peserta; kebutuhan terkait menjadi `drafted`.
3. Klik **Lihat Draft Pesanan** untuk membuka workspace. Pastikan draft belum difinalisasi dan masih menunggu persetujuan manusia. Jika Agent diminta memfinalisasi atau menyetujui otomatis, Agent menolak dan tidak mengubah status apa pun.
4. Agen membutuhkan `GEMINI_API_KEY` dan `GEMINI_MODEL` yang valid serta koneksi internet. Respons bersifat sinkron (maksimal 60 detik); bila database sudah dimodifikasi, jumlah dan nomor order dapat berbeda.

### 4. Alur persetujuan `GO-2026-002`

Data seed `GO-2026-002` adalah **Flat Lid Gelas 72 mm**, 500 pcs @ Rp300, total Rp150.000, dengan Kopi Pagi dan Kopi Kita sudah `approved` serta Kopi Senja masih `pending`.

1. Sebagai **Kopi Senja**, buka **Persetujuan** dan detail `GO-2026-002`.
2. Klik **Tolak Draft**. Kosongkan alasan terlebih dahulu untuk memastikan validasi alasan wajib muncul; lalu isi alasan 1--500 karakter dan konfirmasi. Status order menjadi **`rejected`** (label Ditolak), approval Kopi Senja menjadi `rejected`, dan finalisasi diblokir.
3. Buka **Group Buying** -> workspace `GO-2026-002` -> **Revisi Draft** (tautan revisi juga tersedia dari halaman approval). Ubah jumlah salah satu peserta, misalnya Kopi Senja dari `200` menjadi `210` (total 510 masih dalam tier 400--599), lalu klik **Simpan Revisi Draft**.
4. Pastikan `draft_version` naik dari `1` menjadi `2`, status kembali **`pending_approval`**, approval versi 1 tetap tersimpan untuk audit, dan approval versi 2 berstatus `pending` untuk ketiga peserta. Harga, total, dan pembagian biaya dihitung ulang backend.
5. Masuk sebagai **Kopi Pagi** dan **Kopi Kita** (gunakan jendela terpisah), lalu setujui draft versi 2 dari menu **Persetujuan**. Setelah 2 dari 3 peserta menyetujui, order tetap `pending_approval` dan belum dapat difinalisasi. Masuk kembali sebagai **Kopi Senja** dan setujui draft; setelah semua peserta setuju, status order menjadi **`approved`**.
6. Buka workspace `GO-2026-002` di **Group Buying**, klik **Finalisasi Pesanan**, lalu konfirmasi **Ya, Finalisasi Pesanan**. Status order menjadi **`finalized`** dan muncul di **Riwayat Pesanan**. Finalisasi ulang ditolak. Finalisasi tidak memicu pembayaran atau pengiriman ke supplier.

### 5. Alur undangan UMKM

Pada seed bersih, `GO-2026-002` sudah melibatkan ketiga akun demo, sehingga gunakan draft satu peserta untuk menguji undangan:

1. Sebagai **Kopi Senja**, ajukan kebutuhan **Dome Lid Gelas 72 mm** sebanyak `150` pcs (belum ada kebutuhan seed untuk produk ini), lalu jalankan **AI Procurement** untuk produk tersebut hingga terbentuk draft satu peserta berstatus `pending_approval`.
2. Buka workspace draft, klik **Buat Undangan** (atau menu **Undangan** -> **Buat Undangan**). Pilih mode email ke `kopi.pagi@demo.local` atau mode tautan (`Link undangan`, URL `/invite/<token>` berlaku 72 jam dan hanya dapat dipakai sekali), lalu kirim.
3. Masuk sebagai **Kopi Pagi** di jendela kedua, buka **Undangan** -> **Undangan Masuk** (undangan juga tampil di Dashboard/Group Buying). Sebelum menerima, Kopi Pagi belum dapat membuka workspace draft. Uji **Tolak** dengan alasan opsional: undangan berstatus ditolak dan draft tidak berubah. Pengundang dapat mengirim undangan baru atau membatalkan undangan `pending` dari **Undangan Keluar**.
4. Pada undangan baru, klik **Terima** dan isi jumlah kebutuhan > 0, misalnya `100` pcs. Backend menghitung ulang tier/harga/pembagian biaya, menaikkan `draft_version`, dan membuat approval `pending` baru untuk semua peserta termasuk Kopi Pagi. Kedua peserta harus menyetujui versi terbaru sebelum finalisasi.
5. Undangan pada draft `finalized` tidak dapat diterima (tombol nonaktif dan backend menolak `409`), tetapi masih dapat ditolak. Mode email hanya menerima email UMKM yang sudah terdaftar di Himpun.

### 6. Contoh request API terverifikasi

Ambil access token Supabase Auth dari sesi pengguna yang profil UMKM-nya sudah lengkap, lalu ganti placeholder `<SUPABASE_ACCESS_TOKEN>` di bawah. Jangan memakai service role key sebagai token.

```bash
curl "http://localhost:3000/api/products?search=Gelas%20Plastik%20PET%2016%20oz" \
  -H "Authorization: Bearer <SUPABASE_ACCESS_TOKEN>"
```

Respons `200` (diringkas; field `createdAt` dan `updatedAt` juga dikembalikan):

```json
{
  "data": [
    {
      "id": "c0000000-0000-4000-8000-000000000001",
      "name": "Gelas Plastik PET 16 oz",
      "category": "Gelas Plastik",
      "description": "Gelas plastik bening bahan PET dengan tutup dan sedotan. Cocok untuk kopi dingin, teh, dan minuman es.",
      "size": "16 oz",
      "material": "PET",
      "unit": "pcs",
      "imageUrl": "/products/gelas-pet-16oz.svg",
      "startingPrice": 800
    }
  ]
}
```

Endpoint utama lain:

| Method | Endpoint | Fungsi |
|---|---|---|
| `GET` | `/api/health` | Health check publik |
| `GET` | `/api/products`, `/api/products/:id` | Katalog produk dan detail harga tier supplier |
| `GET`, `POST` | `/api/needs` | Daftar dan pengajuan kebutuhan |
| `POST` | `/api/agent/run` | Jalankan AI Procurement Agent dengan body `{ "instruction": "..." }` |
| `GET`, `POST` | `/api/approvals`, `/api/approvals/:id` | Daftar, detail, dan respons approval |
| `POST` | `/api/group-orders/:id/revise`, `/api/group-orders/:id/finalize` | Revisi draft dan finalisasi order |
| `GET`, `POST` | `/api/invitations`, `/api/invitations/incoming`, `/api/invitations/outgoing` | Daftar dan pembuatan undangan UMKM |
| `GET` | `/api/invitations/link/:token` | Pratinjau tautan undangan (publik) |
| `POST` | `/api/invitations/:id/accept`, `/api/invitations/:id/decline`, `/api/invitations/:id/cancel`, `/api/invitations/link/:token/accept`, `/api/invitations/link/:token/decline` | Respons undangan (terima, tolak, batalkan) |

Semua endpoint bisnis memerlukan header `Authorization: Bearer <access_token_supabase>` dan profil UMKM lengkap; hanya `/api/health` serta pratinjau tautan undangan yang dapat diakses tanpa login.

### Struktur folder singkat

```text
.
├── client/                 # React 19 + Vite 8 + TypeScript + Tailwind CSS v4
│   ├── src/                # pages, components, services, store, routes, transitions
│   ├── scripts/            # pricing.check.ts
│   └── .env.example
├── server/                 # Express 5 + TypeScript
│   ├── src/                # routes, controllers, services, agents, tools, middleware
│   ├── test/               # pricing, phase6, phase7, phase8 (Node test + PGlite)
│   └── .env.example
├── supabase/
│   ├── migrations/         # 4 migration berurutan (schema, approval loop, review fixes, invitations)
│   └── seed.sql            # data demo simulasi (akun, produk, supplier, kebutuhan, order, approval)
├── docs/
│   └── database-schema.md
└── README.md
```

## Demo Credentials

Akun demo berasal dari `supabase/seed.sql` dan sudah terkonfirmasi di Supabase Auth. Password semua akun adalah `demo1234`.

| UMKM | Pemilik | Email | Password |
|---|---|---|---|
| Kopi Senja | Rina Pratama | `kopi.senja@demo.local` | `demo1234` |
| Kopi Pagi | Dimas Saputra | `kopi.pagi@demo.local` | `demo1234` |
| Kopi Kita | Sari Lestari | `kopi.kita@demo.local` | `demo1234` |

Data seed juga mencakup 8 produk kemasan, 3 supplier simulasi, 10 kebutuhan, `GO-2026-001` (`finalized`), dan `GO-2026-002` (`pending_approval`). Halaman login menyediakan tombol masuk cepat untuk ketiga akun demo.

> **Peringatan:** kredensial di atas adalah data simulasi khusus demo dan penilaian, bukan rahasia produksi. Jangan memakai email/password ini di lingkungan produksi; ganti atau hapus akun demo sebelum deployment publik.

## License & Acknowledgments

Repositori ini **belum menyertakan file `LICENSE`**, sehingga lisensi penggunaan dan distribusi kode belum ditetapkan. Sebelum publikasi atau distribusi ulang, tambahkan file lisensi yang dipilih (misalnya lisensi MIT) sesuai keputusan pemilik repositori.

Terima kasih kepada proyek dan platform open-source yang digunakan: React, Vite, Tailwind CSS, React Router, Lucide, GSAP, Lenis, Express, Zod, Supabase (PostgreSQL, Auth, RLS), Google Gemini (`@google/genai`), dan PGlite. Seluruh data produk, supplier, harga, dan akun demo dalam `supabase/seed.sql` bersifat simulasi/fiktif; gambar produk memakai ilustrasi SVG lokal di `client/public/products/`.

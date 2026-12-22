# Himpun

Aplikasi web untuk membantu UMKM menggabungkan kebutuhan pembelian, membandingkan harga supplier, dan membuat draft pesanan kolektif dengan AI Agent serta persetujuan manusia.

Status: **Phase 5 selesai** — frontend Himpun sudah terhubung ke backend Express dan Supabase (Auth, katalog produk, kebutuhan, group buying, persetujuan, riwayat pesanan). AI Procurement masih berupa pratinjau dummy terisolasi. Phase 6 (integrasi Gemini/AI Agent) belum dikerjakan dan menunggu persetujuan. Lihat `implementation-plan.md`, `docs/architecture.md`, dan `design-system/belanjabareng-ai/MASTER.md`.

## Prasyarat

- Node.js 22+ (diuji dengan Node 26.5.0)
- npm (bukan pnpm/yarn)
- Project Supabase yang sudah menjalankan migration dan seed di folder `supabase/`

## Menyiapkan Supabase

1. Buat project Supabase.
2. Jalankan `supabase/migrations/20261221000001_himpun_schema.sql`, lalu `supabase/seed.sql` di SQL Editor.
3. Salin `server/.env.example` menjadi `server/.env` dan `client/.env.example` menjadi `client/.env`, lalu isi nilainya.
4. Pastikan `CLIENT_ORIGIN` di `server/.env` sama dengan URL frontend (`http://localhost:5173`).

## Menjalankan (dua terminal)

Terminal 1 — backend:

```bash
cd server
npm install
npm run dev
```

Terminal 2 — frontend:

```bash
cd client
npm install
npm run dev
```

| Layanan | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend health check | http://localhost:3000/api/health |

## Akun demo

Password semua akun: **`demo1234`**

| UMKM | Pemilik | Email |
|---|---|---|
| Kopi Senja | Rina Pratama | `kopi.senja@demo.local` |
| Kopi Pagi | Dimas Saputra | `kopi.pagi@demo.local` |
| Kopi Kita | Sari Lestari | `kopi.kita@demo.local` |

Halaman login juga menyediakan tombol masuk cepat untuk ketiga akun. Akun demo berasal dari Supabase Auth (`supabase/seed.sql`).

## Data & alur utama Phase 5

- Sumber data aplikasi adalah backend Express yang membaca/menulis ke Supabase. Semua aksi bisnis (buat kebutuhan, setujui/tolak draft, finalisasi pesanan) melewati API backend dan tidak ada di frontend yang memanggil database secara langsung.
- **Dashboard** menampilkan kebutuhan aktif, group order, persetujuan pending, dan total belanja selesai milik UMKM yang sedang login.
- **Katalog Produk** memuat produk beserta tier harga supplier dari backend. Tombol **Ajukan Kebutuhan** pada produk mengisi otomatis formulir kebutuhan.
- **Ajukan Kebutuhan** menyimpan kebutuhan baru ke Supabase. Setelah reload, kebutuhan tetap tampil di daftar "Kebutuhan saya" dan ikut memperbarui statistik dashboard.
- **Group Buying** menampilkan workspace group order milik UMKM. Data seed menyertakan **GO-2026-001** (selesai) dan **GO-2026-002** (menunggu persetujuan, 2 dari 3 peserta sudah setuju).
- **Persetujuan** menampilkan draft yang menunggu keputusan. Penolakan wajib menyertakan alasan dan mengubah status menjadi **Perlu Revisi**; persetujuan mengubah status menjadi **Disetujui** atau **Siap difinalisasi** bila semua peserta setuju.
- **Riwayat Pesanan** menampilkan group order berstatus selesai milik UMKM, dengan pencarian nomor order/nama produk.
- **AI Procurement** masih berupa **pratinjau dummy terisolasi**: simulasi membaca `client/src/data/dummy.ts`, menampilkan pratinjau GO-2026-003, dan tidak menulis apa pun ke backend/Supabase. Banner kuning menandai bahwa data belum tersimpan. Integrasi Gemini dan draft nyata dikerjakan pada Phase 6.

## Data demo & reset

- Data seed berada di `supabase/seed.sql` (akun auth demo, 3 UMKM, 8 produk, supplier, kebutuhan, GO-2026-001/002, dan approval).
- Sesi login disimpan oleh Supabase client di browser dan dihapus saat pengguna menekan **Keluar**.
- Untuk mengembalikan baris seed ke kondisi awal, jalankan ulang `supabase/seed.sql` di SQL Editor. Seed mengembalikan status GO-2026-002 menjadi `pending_approval` dan approval Kopi Senja menjadi `pending`, tetapi **tidak** menghapus baris tambahan buatan pengguna (kebutuhan baru, akun UMKM baru). Untuk reset total, buat ulang database dari migration + seed atau hapus baris tambahan secara manual.
- Pratinjau AI Procurement tidak menulis ke Supabase sehingga tidak perlu di-reset.

## Verifikasi manual persistensi Supabase

1. Jalankan backend dan frontend, lalu buka http://localhost:5173 dan masuk sebagai **Kopi Senja**.
2. Pastikan dashboard menampilkan 1 group order menunggu persetujuan, 250 unit kebutuhan aktif, dan total belanja selesai Rp 153.000. Reload halaman — data tetap sama.
3. Buka **Katalog Produk**, pastikan 8 produk termuat, lalu buka detail salah satu produk dan cek tabel harga tier supplier.
4. Buka **Ajukan Kebutuhan** (atau klik **Ajukan Kebutuhan** dari produk *Gelas Plastik PET 16 oz*), isi jumlah 75 dan catatan penanda, lalu kirim. Reload halaman: kebutuhan tetap ada, dashboard menjadi 3 kebutuhan aktif / 325 unit, dan baris baru terlihat di tabel `purchase_needs` Supabase dengan `status = open` serta `specification_snapshot` terisi.
5. Buka **Persetujuan** → detail GO-2026-002. Coba tolak tanpa alasan (validasi muncul), lalu tolak dengan alasan. Di Supabase, `approvals` Kopi Senja menjadi `rejected` dengan `rejection_reason` dan `responded_at` terisi, `group_orders.status` menjadi `needs_revision`, dan badge persetujuan hilang setelah reload.
6. Jalankan ulang `supabase/seed.sql` (atau ulangi langkah dengan data yang sudah di-reset), lalu buka detail persetujuan GO-2026-002 dan klik **Setujui Draft**. Setelah semua peserta setuju, `group_orders.status` menjadi `approved`. Buka workspace GO-2026-002 dan klik **Finalisasi Pesanan**: status di Supabase menjadi `finalized`, dan GO-2026-002 muncul di **Riwayat Pesanan** (2 pesanan selesai).
7. Uji akses tidak sah: buka jendela incognito dan akses `/app/dashboard` → diarahkan ke `/login`. Daftar akun UMKM baru → halaman menampilkan empty state yang informatif. Akses langsung `/app/group-orders/f0000000-0000-4000-8000-000000000002` sebagai UMKM lain → tampil pesan "Workspace ini milik UMKM lain" (API mengembalikan 403).
8. Buka **AI Procurement**, jalankan simulasi, lalu cek tabel `group_orders` di Supabase: tidak ada baris GO-2026-003 baru dan jumlah baris tidak berubah.
9. Klik **Keluar** → kembali ke halaman login dan `/app/dashboard` tidak bisa diakses lagi.

Setelah verifikasi manual, jalankan ulang `supabase/seed.sql` dan hapus baris kebutuhan/akun uji tambahan bila ingin kembali ke baseline seed.

## Perintah lain

```bash
cd client
npm run lint          # ESLint
npm run build         # TypeScript + Vite production build
npm run test:pricing  # asersi perhitungan tier, pembagian biaya, dan skenario demo

cd ../server
npm run build
npm test              # unit test pricing backend
npm start
```

## Environment variables

Salin `.env.example` menjadi `.env` lalu isi nilainya sendiri. File `.env` tidak di-commit.

- `server/.env.example` — konfigurasi server: `PORT`, `CLIENT_ORIGIN`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`. Variabel Gemini belum dipakai sampai Phase 6.
- `client/.env.example` — konfigurasi frontend: `VITE_API_URL` (default `http://localhost:3000`), `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` atau `GEMINI_API_KEY` di frontend. Frontend hanya memakai anon key untuk Supabase Auth; seluruh operasi bisnis dilakukan melalui backend.

## Struktur

```text
client/                  React 19 + Vite 8 + TypeScript + Tailwind CSS v4 + React Router 8 + Lucide
  src/pages/             Landing, Auth, Dashboard, Products, Needs, Procurement, GroupBuying, Approval, Orders
  src/components/        ui, layout, shared
  src/services/          api.ts, supabase.ts, auth.ts, products.ts, needs.ts, orders.ts, approvals.ts
  src/hooks/             useApiData.ts
  src/store/             AppContext.tsx (sesi Supabase Auth, profil, UMKM aktif, badge persetujuan)
  src/data/              dummy.ts + demoAccounts.ts (akun demo & pratinjau Procurement)
  src/types/             tipe DTO backend; demo.ts untuk tipe data dummy
  src/utils/             pricing, format
  scripts/               pricing.check.ts
server/                  Express 5 + TypeScript (tsx untuk dev)
  src/                   routes, controllers, services, middleware, utils
supabase/                migrations/ (schema + RLS + RPC finalisasi), seed.sql
docs/                    architecture.md
design-system/           belanjabareng-ai/MASTER.md
```

## Testing Phase 5

Otomatis (sudah dijalankan dan lulus):

- `cd client && npm run lint`
- `cd client && npm run build`
- `cd client && npm run test:pricing`
- `cd server && npm run build`
- `cd server && npm test` (8/8 test)

Manual di browser:

1. Jalankan kedua server dan ikuti langkah **Verifikasi manual persistensi Supabase** di atas.
2. Uji state loading/error: matikan sementara backend saat membuka Katalog Produk → muncul pesan kesalahan berbahasa Indonesia dan tombol **Coba lagi**; nyalakan backend lalu klik **Coba lagi**.
3. Uji lebar layar mobile (sekitar 390 px): drawer navigasi, katalog, modal detail, formulir kebutuhan, pratinjau Procurement, group buying, persetujuan, dan riwayat pesanan tanpa overflow horizontal.
4. Pastikan tidak ada error di console browser dan tidak ada dialog `alert`/`confirm` bawaan browser.

## Batasan Phase 5

- AI Procurement masih **pratinjau dummy terisolasi** di browser; integrasi Gemini dan pembuatan draft group order nyata menyusul Phase 6.
- Pembuatan draft group order lintas UMKM oleh Agent belum tersedia di UI Phase 5 (RLS belum membuka daftar kebutuhan UMKM lain untuk penemuan otomatis).
- Katalog produk/supplier bersifat read-only dari backend; belum ada UI atau endpoint admin untuk mengubah katalog.
- Backend belum memiliki rate limiting umum untuk produksi.
- Tidak ada pembayaran, pengiriman, atau integrasi supplier nyata.
- Gambar produk memakai ilustrasi SVG lokal di `client/public/products/`.

## Phase berikutnya

Phase 6: integrasi Gemini/AI Agent. Belum dikerjakan; menunggu persetujuan.

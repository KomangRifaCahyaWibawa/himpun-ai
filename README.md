# BelanjaBareng AI

Aplikasi web untuk membantu UMKM menggabungkan kebutuhan pembelian, membandingkan harga supplier, dan membuat draft pesanan kolektif dengan AI Agent serta persetujuan manusia.

Status: **Phase 2 selesai** — seluruh halaman frontend berjalan dengan dummy data. Menunggu persetujuan untuk Phase 3 (database Supabase). Lihat `implementation-plan.md`, `docs/architecture.md`, dan `design-system/belanjabareng-ai/MASTER.md`.

## Prasyarat

- Node.js 22+ (diuji dengan Node 26.5.0)
- npm (bukan pnpm/yarn)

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

Halaman login juga menyediakan tombol masuk cepat untuk ketiga akun.

## Skenario demo utama

1. Masuk sebagai **Kopi Senja**.
2. Buka **AI Procurement**, pilih produk *Gelas Plastik PET 16 oz*, lalu **Jalankan Agent**.
3. Agent (simulasi Phase 2) menggabungkan kebutuhan 3 UMKM: 100 + 150 + 250 = **500 pcs**, memilih tier **400–599 @ Rp 800**, dan membuat draft **GO-2026-003** senilai **Rp 400.000**.
4. Buka **Persetujuan** / **Group Buying**. Setujui draft sebagai Senja, lalu masuk sebagai Kopi Pagi dan Kopi Kita untuk menyetujui.
5. Setelah semua menyetujui, buka workspace dan **Finalisasi Pesanan**. Pesanan muncul di **Riwayat Pesanan**.
6. Alur penolakan: tolak draft dengan alasan → status menjadi **Perlu Revisi**, finalisasi tidak dapat dilakukan, dan alasan tampil di workspace/persetujuan.

Data demo juga menyertakan **GO-2026-002** yang menunggu persetujuan dan **GO-2026-001** yang sudah selesai.

## Data demo & reset

- Seluruh data Phase 2 disimpan di `localStorage` browser dengan key **`belanjabareng-demo-v1`**.
- Untuk mengulang skenario dari awal: buka DevTools → Application → Local Storage → hapus key tersebut, lalu refresh. Atau jalankan di Console:

```js
localStorage.removeItem('belanjabareng-demo-v1')
```

- Data akun yang dibuat lewat halaman register juga tersimpan di key yang sama.
- Aplikasi tidak mengirim data ke server pada Phase 2; backend hanya menyediakan health check.

## Perintah lain

```bash
cd client
npm run lint          # ESLint
npm run build         # TypeScript + Vite production build
npm run test:pricing  # asersi perhitungan tier, pembagian biaya, dan skenario demo

cd ../server
npm run build
npm start
```

## Environment variables

Salin `.env.example` menjadi `.env` lalu isi nilainya sendiri. File `.env` tidak di-commit.

- `server/.env.example` — konfigurasi server (port, CORS, Supabase, Gemini).
- Variabel frontend (Phase 3): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` atau `GEMINI_API_KEY` di frontend.

## Struktur

```text
client/                  React 19 + Vite 8 + TypeScript + Tailwind CSS v4 + React Router 8 + Lucide
  src/pages/             Landing, Auth, Dashboard, Products, Needs, Procurement, GroupBuying, Approval, Orders
  src/components/        ui, layout, shared
  src/store/             AppProvider/useApp (demo state + localStorage)
  src/data/              dummy data + akun demo
  src/utils/             pricing, format
  scripts/               pricing.check.ts
server/                  Express 5 + TypeScript (tsx untuk dev)
docs/                    architecture.md
design-system/           belanjabareng-ai/MASTER.md
```

## Testing Phase 2

1. Jalankan kedua server.
2. Buka `http://localhost:5173` — landing page tampil, anchor navigasi berfungsi.
3. Masuk dengan akun demo, lalu telusuri seluruh menu sidebar.
4. Uji skenario demo di atas, termasuk penolakan draft dan finalisasi.
5. Coba lebar layar mobile (sekitar 390 px): drawer navigasi, katalog, modal, form kebutuhan, procurement, group buying, persetujuan, dan riwayat pesanan.
6. Pastikan tidak ada error di console browser.

Verifikasi otomatis yang sudah dijalankan: `npm run lint`, `npm run build`, `npm run test:pricing`, alur desktop Playwright (1440 px), dan alur mobile Playwright (390 px, plus pemeriksaan overflow 320/360 px).

## Batasan Phase 2

- AI Agent masih **simulasi deterministik** di browser; integrasi Gemini menyusul Phase 6.
- Harga, supplier, dan status berasal dari data dummy; backend belum menjadi sumber kebenaran.
- Tidak ada pembayaran, pengiriman, atau integrasi supplier nyata.
- Gambar produk memakai ilustrasi SVG lokal di `client/public/products/`.

## Phase berikutnya

Phase 3: membuat project Supabase, migration tabel + RLS, dan seed data demo. Belum dikerjakan; menunggu persetujuan.

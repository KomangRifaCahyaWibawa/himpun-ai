# Himpun

Aplikasi web untuk membantu UMKM menggabungkan kebutuhan pembelian, membandingkan harga supplier, dan membuat draft pesanan kolektif dengan AI Agent serta persetujuan manusia.

Status: **Phase 7 selesai** — alur persetujuan human-in-the-loop berversi: setiap UMKM peserta menyetujui/menolak draft secara individual lewat backend, penolakan menyimpan alasan, revisi draft membuat versi baru yang membatalkan persetujuan lama, dan finalisasi hanya terjadi setelah semua peserta menyetujui versi draft terbaru lalu divalidasi ulang secara transaksional di PostgreSQL. Agent tetap draft-only dan tidak dapat menyetujui/memfinalisasi. Phase 8 belum dikerjakan. Lihat `implementation-plan.md`, `docs/architecture.md`, dan `design-system/belanjabareng-ai/MASTER.md`.

## Prasyarat

- Node.js 22+ (diuji dengan Node 26.5.0)
- npm (bukan pnpm/yarn)
- Project Supabase yang sudah menjalankan migration dan seed di folder `supabase/`
- Gemini API key (Google AI Studio) dan nama model Gemini (`GEMINI_MODEL`) yang tersedia untuk key tersebut

## Menyiapkan Supabase

1. Buat project Supabase.
2. Jalankan migration secara berurutan di SQL Editor: `supabase/migrations/20261221000001_himpun_schema.sql`, lalu `supabase/migrations/20261223000001_phase7_approval_loop.sql`, lalu `supabase/seed.sql`. Untuk project yang sudah menjalankan schema + seed Phase 6, cukup jalankan migration Phase 7 lalu `supabase/seed.sql`.
3. Salin `server/.env.example` menjadi `server/.env` dan `client/.env.example` menjadi `client/.env`, lalu isi nilainya (termasuk `GEMINI_API_KEY` dan `GEMINI_MODEL` di `server/.env`).
4. Pastikan `CLIENT_ORIGIN` di `server/.env` sama dengan URL frontend (`http://localhost:5173`).
5. `GEMINI_API_KEY` dan `GEMINI_MODEL` wajib diisi di `server/.env`. Backend memvalidasi environment saat startup dan berhenti dengan pesan yang hanya menyebut nama field jika ada yang kosong. Frontend tidak memiliki akses ke kunci Gemini dan tidak memakai `VITE_GEMINI_API_KEY`.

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

## Data & alur utama (Phase 5–7)

- Sumber data aplikasi adalah backend Express yang membaca/menulis ke Supabase. Semua aksi bisnis (buat kebutuhan, setujui/tolak draft, revisi draft, finalisasi pesanan) melewati API backend dan tidak ada di frontend yang memanggil database secara langsung.
- **Dashboard** menampilkan kebutuhan aktif, group order, persetujuan pending, dan total belanja selesai milik UMKM yang sedang login.
- **Katalog Produk** memuat produk beserta tier harga supplier dari backend. Tombol **Ajukan Kebutuhan** pada produk mengisi otomatis formulir kebutuhan.
- **Ajukan Kebutuhan** menyimpan kebutuhan baru ke Supabase. Setelah reload, kebutuhan tetap tampil di daftar "Kebutuhan saya" dan ikut memperbarui statistik dashboard.
- **Group Buying** menampilkan workspace group order milik UMKM. Data seed menyertakan **GO-2026-001** (selesai) dan **GO-2026-002** (menunggu persetujuan, 2 dari 3 peserta sudah setuju).
- **Persetujuan** menampilkan daftar approval versi draft terbaru milik UMKM yang login: nomor order, nama produk, total quantity, biaya bagian UMKM, status approval, dan waktu pengajuan. Halaman detail menampilkan produk/spesifikasi, supplier, harga satuan, biaya UMKM, status semua peserta, serta tombol **Setujui** dan **Tolak** (alasan wajib 1–500 karakter). Identitas approver diambil dari sesi + profil terverifikasi di backend; UMKM lain tidak dapat merespons approval bukan miliknya. Setelah keputusan, UI memuat ulang state terbaru dari database.
- **Penolakan** mengubah `group_orders.status` menjadi `rejected` (label UI **Ditolak**) dan menyimpan alasan, approver, serta waktu respons. Finalisasi diblokir dan peserta lain tidak bisa mengubah outcome; jalur perbaikan adalah **Revisi Draft** di workspace (atau tautan dari halaman approval) yang menaikkan `draft_version`, menghitung ulang harga dari `supplier_prices`, membuat approval `pending` baru, dan mempertahankan baris approval lama untuk audit. Semua peserta harus menyetujui versi terbaru.
- **Setujui** menyimpan `approved` + `approver_user_id` + `responded_at`. Status order tetap `pending_approval` sampai seluruh peserta versi draft terbaru menyetujui; baru setelah itu menjadi `approved` dan dapat difinalisasi.
- **Finalisasi** hanya dapat dilakukan peserta setelah semua peserta versi terbaru `approved` (tidak ada `pending`/`rejected`), dan RPC `finalize_group_order` memvalidasi ulang status, jumlah peserta, kelengkapan approval, serta total item secara transaksional. Finalisasi berulang ditolak.
- **Riwayat Pesanan** menampilkan group order berstatus selesai milik UMKM, dengan pencarian nomor order/nama produk.
- **AI Procurement** memanggil `POST /api/agent/run` (body `{ instruction }`, maks. 1.000 karakter di backend; textarea UI maks. 500 karakter dan otomatis menyertakan produk target beserta spesifikasinya ke dalam instruksi). Backend menjalankan Gemini via `@google/genai` dengan lima tool server-side secara berurutan: `get_business_needs` → `find_matching_products` → `compare_supplier_prices` → `calculate_group_order` → `create_order_draft` (maksimal 8 tool call, timeout total 60 detik). UI menampilkan ringkasan langkah nyata (bukan chain-of-thought), tabel perbandingan supplier, perhitungan/pembagian biaya dan estimasi penghematan, kebutuhan yang dikecualikan, serta ringkasan draft. Draft disimpan nyata ke Supabase dengan status `pending_approval` (beserta item dan approval `pending`); Agent tidak pernah memfinalisasi atau mengubah approval. Kondisi tanpa kebutuhan aktif, tidak ada produk cocok, spesifikasi belum lengkap (`belum dapat dipastikan cocok`), total di bawah minimum tier, data harga/tier belum tersedia, atau total di atas tier maksimum (pada seed PET 16 oz: 599 unit → tampil "Hubungi supplier") menghasilkan peringatan tanpa draft. Semua angka, supplier, dan status berasal dari database/backend; tidak ada harga atau supplier karangan.
- **Akses data Agent:** kebutuhan berstatus `open` milik UMKM lain dapat dibaca untuk pencocokan pembelian bersama; kebutuhan non-open hanya terlihat oleh UMKM pemiliknya atau admin. Pembuatan draft tetap mensyaratkan pemanggil memiliki minimal satu kebutuhan yang disertakan (kecuali admin), dan `supplier_id` yang boleh dipakai hanyalah supplier terbaik hasil perhitungan backend.

## Data demo & reset

- Data seed berada di `supabase/seed.sql` (akun auth demo, 3 UMKM, 8 produk, supplier, kebutuhan, GO-2026-001/002, dan approval).
- Sesi login disimpan oleh Supabase client di browser dan dihapus saat pengguna menekan **Keluar**.
- Untuk mengembalikan baris seed ke kondisi awal, jalankan ulang `supabase/seed.sql` di SQL Editor. Seed mengembalikan GO-2026-002 menjadi `pending_approval` dengan `draft_version = 1`, approval versi 1 Kopi Senja menjadi `pending`, dan identitas approver seed; baris approval versi lebih tinggi yang pernah dibuat tetap tersimpan untuk audit tetapi tidak dihitung selama `draft_version` kembali ke 1. Seed **tidak** menghapus baris tambahan buatan pengguna (kebutuhan baru, akun UMKM baru). Untuk reset total, buat ulang database dari migration + seed atau hapus baris tambahan secara manual.
- Draft dari AI Procurement ditulis nyata ke Supabase (`group_orders` berstatus `pending_approval`, `group_order_items`, `approvals` berstatus `pending`, dan `purchase_needs` terkait menjadi `drafted` dengan `group_order_id` terisi). Untuk membersihkan draft uji: kembalikan kebutuhan terkait ke `status = 'open'` dan `group_order_id = null`, lalu hapus baris `group_orders` draft tersebut (item dan approval ikut terhapus karena cascade). Menjalankan ulang seed tidak menghapus draft/order tambahan tersebut.

## Verifikasi manual persistensi Supabase

1. Jalankan backend dan frontend, lalu buka http://localhost:5173 dan masuk sebagai **Kopi Senja**.
2. Pastikan dashboard menampilkan 1 group order menunggu persetujuan, 250 unit kebutuhan aktif, dan total belanja selesai Rp 153.000. Reload halaman — data tetap sama.
3. Buka **Katalog Produk**, pastikan 8 produk termuat, lalu buka detail salah satu produk dan cek tabel harga tier supplier.
4. Buka **Ajukan Kebutuhan** (atau klik **Ajukan Kebutuhan** dari produk *Gelas Plastik PET 16 oz*), isi jumlah 75 dan catatan penanda, lalu kirim. Reload halaman: kebutuhan tetap ada, dashboard menjadi 3 kebutuhan aktif / 325 unit, dan baris baru terlihat di tabel `purchase_needs` Supabase dengan `status = open` serta `specification_snapshot` terisi.
5. Buka **Persetujuan** → detail GO-2026-002. Coba tolak tanpa alasan (validasi muncul), lalu tolak dengan alasan. Di Supabase, `approvals` Kopi Senja menjadi `rejected` dengan `rejection_reason`, `approver_user_id`, dan `responded_at` terisi; `group_orders.status` menjadi `rejected` (label **Ditolak**); finalisasi diblokir; badge persetujuan pending hilang setelah reload.
6. Dari halaman detail approval atau workspace GO-2026-002, buka **Revisi Draft** (ubah jumlah peserta/supplier bila perlu) lalu simpan. `group_orders.draft_version` naik menjadi 2 dan status kembali `pending_approval`; baris `approvals` versi 1 tetap ada sebagai audit, sedangkan versi 2 berisi approval `pending` baru untuk semua peserta. Respons terhadap approval versi lama ditolak `409 APPROVAL_STALE_VERSION`.
7. Setujui approval versi 2. Setelah 2 dari 3 peserta setuju, `group_orders.status` tetap `pending_approval` dan tombol finalisasi ditolak backend (`409 GROUP_ORDER_NOT_APPROVED`). Setelah peserta ketiga setuju, status menjadi `approved`. Buka workspace GO-2026-002 dan klik **Finalisasi Pesanan**: status di Supabase menjadi `finalized`, dan GO-2026-002 muncul di **Riwayat Pesanan** (2 pesanan selesai). Finalisasi ulang ditolak `409 GROUP_ORDER_ALREADY_FINALIZED`.
8. Uji akses tidak sah: buka jendela incognito dan akses `/app/dashboard` → diarahkan ke `/login`. Daftar akun UMKM baru → halaman menampilkan empty state yang informatif. Akses langsung `/app/group-orders/f0000000-0000-4000-8000-000000000002` atau approval order tersebut sebagai UMKM lain → API mengembalikan 403; RLS tidak menampilkan approval/order tersebut.
9. Buka **AI Procurement**, pilih produk **Gelas Plastik PET 16 oz** (data seed: Kopi Senja 100, Kopi Pagi 150, Kopi Kita 250 = 500 pcs), lalu jalankan instruksi untuk membandingkan supplier dan membuat draft. Pastikan UI menampilkan langkah tool, perbandingan supplier (CV Kemasan Nusantara Rp800/pcs untuk tier 400–599 pcs), total 500 pcs / Rp400.000, penghematan Rp75.000, dan ringkasan draft **GO-2026-003** berstatus `pending_approval`; cek baris nyata di `group_orders`, `group_order_items`, `approvals`, dan `purchase_needs` (`drafted`). Draft tidak boleh langsung difinalisasi oleh Agent — persetujuan tetap dilakukan manusia lewat menu **Persetujuan**.
10. Uji kondisi peringatan Agent: sementara buat total kebutuhan uji berada di bawah minimum, di atas 599 unit, atau tanpa data harga/tier untuk produk uji, lalu jalankan Agent pada produk tersebut → UI menampilkan status peringatan berbahasa Indonesia dan tidak menambah draft/order. Hapus atau kembalikan data uji setelah selesai.
11. Klik **Keluar** → kembali ke halaman login dan `/app/dashboard` tidak bisa diakses lagi.

Setelah verifikasi manual, jalankan ulang `supabase/seed.sql` dan hapus baris kebutuhan/akun uji tambahan bila ingin kembali ke baseline seed.

## Perintah lain

```bash
cd client
npm run lint          # ESLint
npm run build         # TypeScript + Vite production build
npm run test:pricing  # asersi perhitungan tier, pembagian biaya, dan skenario demo

cd ../server
npm run build
npm test              # pricing + error mapping Gemini + test Phase 7 (PGlite: migration, RPC, RLS, Agent)
npm start
```

Uji live Gemini (tidak dijalankan otomatis oleh `npm test`) membutuhkan `GEMINI_API_KEY` valid di `server/.env`, `GEMINI_MODEL` yang tersedia, koneksi jaringan, serta backend dan Supabase yang aktif.

## Environment variables

Salin `.env.example` menjadi `.env` lalu isi nilainya sendiri. File `.env` tidak di-commit.

- `server/.env.example` — konfigurasi server: `PORT`, `CLIENT_ORIGIN`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`. `GEMINI_API_KEY` dan `GEMINI_MODEL` wajib diisi; `env.ts` memvalidasi saat startup dan gagal dengan pesan yang tidak membocorkan nilai rahasia.
- `client/.env.example` — konfigurasi frontend: `VITE_API_URL` (default `http://localhost:3000`), `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` atau `GEMINI_API_KEY` di frontend, dan jangan membuat `VITE_GEMINI_API_KEY`. Frontend hanya memakai anon key untuk Supabase Auth; seluruh operasi bisnis dan panggilan Gemini dilakukan melalui backend.

## Struktur

```text
client/                  React 19 + Vite 8 + TypeScript + Tailwind CSS v4 + React Router 8 + Lucide
  src/pages/             Landing, Auth, Dashboard, Products, Needs, Procurement, GroupBuying, Approval, Orders
  src/components/        ui, layout, shared
  src/services/          api.ts, supabase.ts, auth.ts, products.ts, needs.ts, orders.ts, approvals.ts, agent.ts
  src/hooks/             useApiData.ts
  src/store/             AppContext.tsx (sesi Supabase Auth, profil, UMKM aktif, badge persetujuan)
  src/data/              dummy.ts + demoAccounts.ts (data demo lama & akun demo; Procurement aktif memakai API)
  src/types/             tipe DTO backend; demo.ts untuk tipe data dummy lama
  src/utils/             pricing, format
  scripts/               pricing.check.ts
server/                  Express 5 + TypeScript (tsx untuk dev)
  src/                   routes, controllers, services, middleware, utils,
                         agents/procurementAgent.ts (loop Gemini),
                         tools/procurementTools.ts (deklarasi + eksekusi 5 tool)
supabase/                migrations/ (schema + RLS + RPC finalisasi + migration Phase 7 approval berversi), seed.sql
docs/                    architecture.md
design-system/           belanjabareng-ai/MASTER.md
```

## Testing Phase 5–7

Otomatis (sudah dijalankan dan lulus):

- `cd client && npm run lint`
- `cd client && npm run build`
- `cd client && npm run test:pricing`
- `cd server && npm run build`
- `cd server && npm test` (21/21 test: 8 pricing + 5 error mapping/transient Gemini/Phase 6 + 8 Phase 7)
- Test Phase 7 (`server/test/phase7.test.ts`) memakai PostgreSQL WASM lokal `@electric-sql/pglite` untuk menjalankan migration Phase 1 + Phase 7 lalu menguji: (A) semua peserta setuju → `approved` → finalisasi, identitas approver + waktu tersimpan; (B) 2/3 setuju → tetap `pending_approval`, finalisasi ditolak; (C) penolakan → `rejected`, alasan/approver/waktu tersimpan, finalisasi dan approval lanjutan diblokir; (D) UMKM lain/peserta lain/admin ditolak `APPROVAL_FORBIDDEN`, respons duplikat ditolak, dan RLS menyembunyikan approval/order dari non-peserta; (E) revisi menaikkan versi, menyimpan item/total/supplier baru, mempertahankan approval lama, membuat approval baru `pending`, menolak respons versi lama (`APPROVAL_STALE_VERSION`), dan revisi setelah finalisasi ditolak; (F) finalisasi berulang ditolak `GROUP_ORDER_ALREADY_FINALIZED` tanpa data ganda; (G) Agent menolak nama tool approval/finalisasi/revisi dengan 403 `APPROVAL_BYPASS_ATTEMPT`; mapper hanya menampilkan approval versi draft saat ini.

Catatan verifikasi live Phase 7: migration `20261223000001_phase7_approval_loop.sql` belum diterapkan ke project Supabase live; alur RPC/RLS divalidasi lewat PGlite, sehingga verifikasi live terhadap project tersebut menunggu pemilik database menjalankan migration + seed di SQL Editor.

Live Gemini (23 Desember 2026, backend + Supabase aktif, dibersihkan kembali ke baseline setelah tiap skenario):

- Koneksi model terkonfigurasi via `@google/genai` dan function calling berhasil (model `GEMINI_MODEL` di `server/.env`; kunci tidak pernah dikirim ke frontend/log/response).
- **Draft 500 pcs berhasil:** HTTP 200 `success`, 5 langkah tool berurutan (`get_business_needs` → `find_matching_products` → `compare_supplier_prices` → `calculate_group_order` → `create_order_draft`), supplier CV Kemasan Nusantara Rp800/pcs tier 400–599 pcs, total Rp400.000, item Senja 100/Rp80.000, Pagi 150/Rp120.000, Kita 250/Rp200.000, 3 approval `pending`, draft GO-2026-003 `pending_approval`, penghematan Rp75.000; data terbaca ulang di Supabase dan kebutuhan seed menjadi `drafted`. Draft uji lalu dihapus dan baseline dipulihkan (2 order seed, 6 approval, 9 kebutuhan open termasuk data tambahan Rifa Coffee).
- **Di atas maksimum 600 pcs:** HTTP 200 `warning`, pesan "Hubungi supplier", tanpa langkah hitung/draft, database tidak berubah.
- **Permintaan finalisasi/bypass approval:** HTTP 200 `warning`, Agent menolak dan menjelaskan hanya bisa membuat draft, tidak ada tool approval/finalisasi, database tidak berubah.
- **Tidak ada kebutuhan aktif:** `warning`, hanya `get_business_needs`, tidak ada draft; kebutuhan dipulihkan (9 open).
- **Tidak ada produk cocok (PET 22 oz):** `warning`, tidak ada perbandingan/perhitungan/draft.
- **Spesifikasi belum lengkap (material kosong):** `warning`, `find_matching_products` menandai "belum dapat dipastikan cocok", tidak ada draft.
- **Di bawah minimum (Cup Holder 50 pcs, min 100):** `warning` status `below_minimum`, kekurangan 50 pcs dijelaskan, tanpa hitung/draft.
- **Data harga hilang dan celah tier:** `warning` status `unavailable` (min/max null atau min 100/max 599), tanpa draft; baris `supplier_prices` dipulihkan persis seperti semula.
- **Konkurensi & rate limit:** dua request bersamaan → satu 200, satu 409 `CONCURRENT_RUN`; request ke-11 dalam satu menit → 429 `RATE_LIMIT_EXCEEDED` dengan `details.retryAfterMs`; database tidak berubah.
- **Error provider/konfigurasi:** `GEMINI_MODEL` tidak valid → 502 `GEMINI_MODEL_UNAVAILABLE` (`retryable: true`, tanpa membocorkan kunci/detail provider); startup tanpa `GEMINI_API_KEY` gagal validasi dengan pesan nama field saja; satu error provider sementara (502/504) terpetakan ke `GEMINI_REQUEST_FAILED` dan percobaan ulang segera berhasil.
- **Auth & validasi:** tanpa token / token salah → 401 `UNAUTHORIZED`; instruksi kosong / field body tambahan → 400 `VALIDATION_ERROR`.

Manual di browser (disarankan sebelum demo):

1. Jalankan kedua server dan ikuti langkah **Verifikasi manual persistensi Supabase** di atas.
2. Uji state loading/error: matikan sementara backend saat membuka halaman → muncul pesan kesalahan berbahasa Indonesia dan tombol **Coba lagi**; nyalakan backend lalu klik **Coba lagi**.
3. Uji lebar layar mobile (sekitar 390 px): drawer navigasi, halaman AI Procurement (pemilih produk, hasil sukses, peringatan, tabel perbandingan supplier), katalog, formulir kebutuhan, group buying, persetujuan, dan riwayat pesanan tanpa overflow horizontal.
4. Pastikan tidak ada error di console browser dan tidak ada dialog `alert`/`confirm` bawaan browser.

## Batasan Phase 6–7

- Agent hanya dapat membuat draft `pending_approval`; tidak ada tool untuk menyetujui, menolak, memfinalisasi, merevisi, atau mengubah status approval. Nama tool yang cocok pola approval/finalisasi/revisi/respond ditolak 403 `APPROVAL_BYPASS_ATTEMPT`. Persetujuan/finalisasi tetap dilakukan manusia melalui halaman dan endpoint approval. `submit_approved_order` tidak diimplementasikan.
- Persetujuan berversi per draft: setiap revisi draft menaikkan `draft_version` dan membuat baris approval `pending` baru; baris approval versi lama disimpan untuk audit dan tidak dihitung untuk status/finalisasi/daftar approval saat ini.
- Revisi draft saat ini hanya mengubah jumlah peserta dan supplier (produk/spesifikasi tidak berubah) lewat `POST /api/group-orders/:id/revise`; harga dan total selalu dihitung ulang backend dari `supplier_prices`.
- Semua peserta versi draft terbaru harus `approved` sebelum order menjadi `approved` dan dapat difinalisasi. Penolakan mengubah status order menjadi `rejected` dan tidak pernah menghapus peserta atau mengubah jumlah otomatis.
- Finalisasi tidak memicu pengiriman supplier, pembayaran, atau integrasi eksternal apa pun; tidak ada payment gateway.
- Status `needs_revision` tetap ada di skema/tipe untuk kompatibilitas data lama, tetapi alur Phase 7 memakai `rejected` dan revisi draft membuat versi baru.
- Perubahan status approval/finalisasi dicatat lewat kolom `approvals`/`group_orders` (`status`, `approver_user_id`, `responded_at`, `rejection_reason`, `updated_at`); belum ada tabel audit log terpisah.
- Response Agent sinkron (belum streaming/SSE); aktivitas tool ditampilkan setelah response diterima.
- Lock satu run aktif per user dan rate limit 10 run/menit per user disimpan di memori proses backend (belum shared store antar-instance; reset saat restart).
- Batas: 8 pemanggilan tool per run, 60 detik total, 30 detik per request Gemini, retry maksimal 2 percobaan per turn hanya untuk error sementara. Provider Gemini kadang lambat/timeout (504) sehingga request masih bisa berakhir 502/504 dengan pesan ramah untuk dicoba ulang.
- Spesifikasi dicocokkan deterministik pada kategori, ukuran, material, dan satuan; kebutuhan dengan spesifikasi tidak lengkap ditandai belum dapat dipastikan cocok dan tidak dimasukkan ke perhitungan/draft.
- Kebutuhan `open` lintas UMKM dapat dibaca Agent untuk pencocokan kolektif; draft mensyaratkan pemanggil memiliki minimal satu kebutuhan yang disertakan (kecuali admin).
- Model Gemini dibaca dari `GEMINI_MODEL` saat startup; mengganti model memerlukan restart backend. Tidak ada UI admin untuk mengubah katalog/harga.
- Katalog produk/supplier dan tier harga bersifat read-only dari backend; tidak ada pembayaran, pengiriman, atau integrasi supplier nyata. Backend belum memiliki rate limiting umum untuk endpoint non-Agent.
- Gambar produk memakai ilustrasi SVG lokal di `client/public/products/`.

## Phase berikutnya

Phase 8 belum dikerjakan; menunggu persetujuan.

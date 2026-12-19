# Architecture — BelanjaBareng AI

**Status:** Draf awal Phase 0  
**Tanggal:** 19 Desember 2026  
**Referensi:** `PRD.md`, `implementation-plan.md`

---

## 1. Prinsip Arsitektur

1. **Backend adalah sumber kebenaran.** Harga, total, pembagian biaya, dan status approval dihitung/di validasi di backend.
2. **AI hanya orkestrator.** Agent memanggil tools; Agent tidak mengakses database langsung dan tidak boleh mengarang harga, supplier, atau status.
3. **Human-in-the-loop wajib.** Draft tidak pernah menjadi pesanan final tanpa persetujuan seluruh peserta dan validasi backend.
4. **Sesedikit mungkin komponen.** SPA + REST API + PostgreSQL. Tanpa ORM, tanpa state library, tanpa UI kit.
5. **Rahasia hanya di server.** Gemini key dan Supabase service role key tidak pernah masuk bundle frontend.

---

## 2. Gambaran Sistem

```text
┌──────────────────────────────┐
│ Browser                      │
│ React SPA (Vite, TS)         │
│ Tailwind, Lucide, React Router│
└──────────────┬───────────────┘
               │ HTTPS + JWT (Supabase access token)
               ▼
┌──────────────────────────────┐        ┌─────────────────────┐
│ Express API (Node, TS)       │───────▶│ Gemini API          │
│ - auth middleware            │        │ function calling    │
│ - validasi (Zod)             │        └─────────────────────┘
│ - business logic             │
│ - agent loop + tools         │
└──────────────┬───────────────┘
               │ Supabase JS (user-scoped / service role)
               ▼
┌──────────────────────────────┐
│ Supabase                     │
│ - PostgreSQL + RLS           │
│ - Auth (email/password)      │
└──────────────────────────────┘
```

Alur auth:

1. Frontend login/register lewat Supabase Auth.
2. Supabase mengembalikan access token (JWT).
3. Frontend mengirim `Authorization: Bearer <token>` ke API.
4. Backend memverifikasi token, memuat profil `users` + `businesses`, lalu menjalankan request sesuai hak akses.

---

## 3. Frontend

### 3.1 Route

| Path | Halaman | Akses |
|---|---|---|
| `/` | Landing page | Publik |
| `/login` | Login | Publik |
| `/register` | Register | Publik |
| `/app/dashboard` | Dashboard UMKM | Login |
| `/app/products` | Product catalog | Login |
| `/app/needs/new` | Submit needs | Login |
| `/app/procurement` | AI Procurement Assistant | Login |
| `/app/group-orders` | Daftar group order | Login |
| `/app/group-orders/:id` | Group buying workspace | Peserta/admin |
| `/app/approvals` | Daftar draft menunggu persetujuan | Login |
| `/app/approvals/:id` | Detail approval | Peserta/admin |
| `/app/orders` | Order history | Login |

Admin (jika disetujui): `/app/admin/products`, `/app/admin/suppliers`.

### 3.2 Layout

- `PublicLayout`: navbar + footer untuk landing, login, register.
- `AppLayout`: sidebar tetap + topbar (nama UMKM, user, logout) + area konten.
- Sidebar berisi maksimal 6 item utama: Dashboard, Products, Submit Needs, AI Procurement, Group Orders, Approvals, Order History.
- Mobile: sidebar menjadi drawer; tabel berubah menjadi daftar kartu ringkas bila perlu.

### 3.3 Struktur kode

```text
src/
├── components/
│   ├── ui/          Button, Input, Select, Badge, Table, Modal, Spinner, EmptyState
│   ├── layout/      PublicLayout, AppLayout, Sidebar, Topbar
│   └── shared/      PageHeader, StatusBadge, ConfirmDialog, StatTile
├── pages/           satu folder per halaman
├── services/        api.ts, auth.ts, products.ts, needs.ts, orders.ts, agent.ts
├── hooks/           useAuth, useFetch (opsional, hanya jika terbukti perlu)
├── types/           tipe data bersama frontend
├── utils/           formatRupiah, formatDate, cn
├── routes/          definisi route + ProtectedRoute
├── App.tsx
└── main.tsx
```

### 3.4 State dan data

- `AuthContext`: session Supabase, profil user, business, role, loading.
- Data halaman diambil lewat service `fetch` dengan token.
- Tidak ada cache global. Setiap halaman memuat datanya sendiri; refresh setelah aksi.
- Loading, empty, dan error state wajib ada di setiap halaman data.
- Tidak memakai React Query/Redux.

### 3.5 Design system

- Sumber utama: palet dan tipografi PRD (Forest Green, Plus Jakarta Sans).
- Phase 2 menjalankan `ui-ux-pro-max` untuk melengkapi spacing, layout, komponen, dan UX; hasil disimpan di `design-system/belanjabareng-ai/MASTER.md`.
- Token warna dan spacing ditulis sebagai CSS variables di `src/index.css`, dipakai lewat Tailwind v4 `@theme`.
- Ikon: Lucide React. Tanpa emoji.

---

## 4. Backend

### 4.1 Struktur

```text
server/src/
├── config/       env.ts, supabase.ts (user client + admin client)
├── middleware/   auth.ts, validate.ts, error.ts
├── routes/       products.ts, needs.ts, orders.ts, approvals.ts, agent.ts, auth.ts
├── controllers/  handler per endpoint
├── services/     productService, needService, pricingService, orderService, approvalService, profileService
├── agents/       procurementAgent.ts (loop Gemini)
├── tools/        getBusinessNeeds, findMatchingProducts, calculateGroupOrder,
│                 compareSupplierPrices, createOrderDraft, submitApprovedOrder
├── types/        tipe domain + tipe request/response
└── index.ts      bootstrap Express
```

### 4.2 Pipeline request

1. `cors` (origin frontend).
2. `express.json()` dengan batas ukuran kecil.
3. Auth middleware (kecuali `/api/health`).
4. Validasi Zod pada body/params/query.
5. Controller → service.
6. Error handler terpusat.

Format error:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Jumlah minimal 1", "details": [] } }
```

Kode status: 400 validasi, 401 belum login, 403 bukan haknya, 404 tidak ditemukan, 409 konflik status, 500 error server.

### 4.3 Dua client Supabase

| Client | Key | Dipakai untuk |
|---|---|---|
| User-scoped | Anon key + JWT user | Operasi baca yang tunduk pada RLS (produk, kebutuhan sendiri, group order yang diikuti) |
| Admin | Service role key | Semua penulisan setelah backend memvalidasi hak: profil, kebutuhan, draft, approval, finalisasi |

Aturan: frontend tidak menulis langsung ke tabel; semua mutasi lewat API. RLS memastikan baca langsung (jika ada) hanya untuk data yang berhak. Service role tidak pernah dikirim ke frontend; setiap pemakaian admin client didahului pengecekan `req.user` dan role/partisipasi.

### 4.4 Auth middleware

1. Ambil token dari header `Authorization`.
2. Verifikasi dengan `supabase.auth.getUser(token)`.
3. Muat profil dari `users` (id, business_id, role) + `businesses`.
4. Tolak jika profil belum lengkap (kecuali endpoint complete-profile).
5. Simpan `req.user = { id, email, businessId, role }`.

Registrasi:

1. Frontend `supabase.auth.signUp({ email, password })`.
2. Frontend memanggil `POST /api/auth/complete-profile` dengan nama pemilik, nama UMKM, tipe usaha, alamat.
3. Backend memvalidasi token lalu membuat `businesses` + `users` dalam satu fungsi database (RPC) agar tidak setengah jadi.
4. Jika profil sudah ada, endpoint bersifat idempotent (tidak membuat duplikat).

---

## 5. Database

Semua tabel memakai `uuid` primary key (`gen_random_uuid()`), `created_at timestamptz default now()`. Uang disimpan sebagai integer rupiah (tanpa desimal).

### 5.1 Tabel dan relasi

```text
auth.users (Supabase)
    │ 1:1
    ▼
users ───────────────▶ businesses
                           │
                           │ 1:N
                           ▼
purchase_needs ───────▶ products ◀────── supplier_prices ──────▶ suppliers
                           │                    │
                           │                    │
                           ▼                    ▼
                    group_order_items ─────▶ group_orders
                           │                    │
                           │                    │ 1:N
                           ▼                    ▼
                       businesses           approvals
```

### 5.2 Definisi tabel

**businesses**

| Kolom | Tipe | Aturan |
|---|---|---|
| id | uuid | PK |
| name | text | not null |
| owner_name | text | not null |
| business_type | text | not null |
| address | text | null |
| created_at | timestamptz | default now() |

**users** (profil, terhubung ke Supabase Auth)

| Kolom | Tipe | Aturan |
|---|---|---|
| id | uuid | PK, FK → `auth.users(id)` on delete cascade |
| business_id | uuid | FK → `businesses(id)`, not null |
| full_name | text | not null |
| email | text | not null, unique |
| role | text | not null default `'owner'`, check in (`owner`, `admin`) |
| created_at | timestamptz | default now() |

**products**

| Kolom | Tipe | Aturan |
|---|---|---|
| id | uuid | PK |
| name | text | not null |
| category | text | not null (contoh: gelas plastik, tutup gelas, paper bag, kemasan makanan) |
| description | text | null |
| size | text | null (contoh: 16 oz) |
| material | text | null (contoh: PET) |
| unit | text | not null default `'pcs'` |
| image_url | text | null |
| created_at | timestamptz | default now() |

**suppliers**

| Kolom | Tipe | Aturan |
|---|---|---|
| id | uuid | PK |
| name | text | not null |
| description | text | null |
| created_at | timestamptz | default now() |

**supplier_prices**

| Kolom | Tipe | Aturan |
|---|---|---|
| id | uuid | PK |
| supplier_id | uuid | FK → `suppliers(id)`, not null |
| product_id | uuid | FK → `products(id)`, not null |
| min_quantity | integer | not null, > 0 |
| max_quantity | integer | not null, >= min_quantity |
| unit_price | integer | not null, >= 0 |
| updated_at | timestamptz | default now() |

Unique: `(supplier_id, product_id, min_quantity)`. Index: `(product_id, min_quantity)`.

**purchase_needs**

| Kolom | Tipe | Aturan |
|---|---|---|
| id | uuid | PK |
| business_id | uuid | FK → `businesses(id)`, not null |
| product_id | uuid | FK → `products(id)`, not null |
| quantity | integer | not null, > 0 |
| specification_snapshot | jsonb | not null (salinan size/material/category/unit saat submit) |
| status | text | not null default `'open'`, check in (`open`, `matched`, `drafted`, `cancelled`) |
| created_at | timestamptz | default now() |

**group_orders**

| Kolom | Tipe | Aturan |
|---|---|---|
| id | uuid | PK |
| order_number | text | not null, unique (contoh: `GO-20261219-001`) |
| status | text | not null default `'draft'`, check in (`draft`, `pending_approval`, `approved`, `rejected`, `needs_revision`, `finalized`) |
| total_quantity | integer | not null, > 0 |
| total_amount | integer | not null, >= 0 |
| supplier_id | uuid | FK → `suppliers(id)`, not null |
| created_at | timestamptz | default now() |
| updated_at | timestamptz | default now() |

Catatan: `finalized` ditambahkan agar riwayat punya status final yang jelas (lihat open decision).

**group_order_items**

| Kolom | Tipe | Aturan |
|---|---|---|
| id | uuid | PK |
| group_order_id | uuid | FK → `group_orders(id)` on delete cascade, not null |
| business_id | uuid | FK → `businesses(id)`, not null |
| product_id | uuid | FK → `products(id)`, not null |
| quantity | integer | not null, > 0 |
| unit_price | integer | not null, >= 0 |
| subtotal | integer | not null, >= 0 |

Unique: `(group_order_id, business_id, product_id)`. Check: `subtotal = quantity * unit_price` tidak bisa dicek otomatis tanpa trigger; validasi di backend.

**approvals**

| Kolom | Tipe | Aturan |
|---|---|---|
| id | uuid | PK |
| group_order_id | uuid | FK → `group_orders(id)` on delete cascade, not null |
| business_id | uuid | FK → `businesses(id)`, not null |
| status | text | not null default `'pending'`, check in (`pending`, `approved`, `rejected`) |
| rejection_reason | text | null; wajib jika status `rejected` |
| responded_at | timestamptz | null |
| created_at | timestamptz | default now() |

Unique: `(group_order_id, business_id)`.

### 5.3 RLS (ringkasan policy)

| Tabel | Owner UMKM | Admin |
|---|---|---|
| businesses | select milik sendiri | all |
| users | select milik sendiri | all |
| products | select semua | all |
| suppliers | select semua | all |
| supplier_prices | select semua | all |
| purchase_needs | select milik business sendiri | all |
| group_orders | select jika business ikut di `group_order_items`/`approvals` | all |
| group_order_items | select jika business sendiri atau peserta order yang sama | all |
| approvals | select milik sendiri | all |

Semua penulisan dilakukan backend memakai admin client setelah validasi; client hanya membaca. Helper `is_admin()` memakai `security definer` agar tidak rekursif. Policy detail ditulis dan diuji pada Phase 3.

### 5.4 Finalisasi aman

Finalisasi memakai fungsi PostgreSQL `finalize_group_order(order_id)`:

1. Kunci baris group order (`select ... for update`).
2. Pastikan status `approved`.
3. Pastikan jumlah approval = jumlah peserta dan semuanya `approved`.
4. Ubah status menjadi `finalized`, set `updated_at`.
5. Kembalikan hasil.

Backend memanggil RPC ini setelah memeriksa bahwa user adalah peserta. Ini mencegah finalisasi lewat request langsung dan mencegah race condition.

---

## 6. API

Semua endpoint (kecuali health) memerlukan JWT.

| Method | Endpoint | Fungsi | Akses |
|---|---|---|---|
| GET | `/api/health` | Health check | Publik |
| GET | `/api/me` | Profil + business + role | Login |
| POST | `/api/auth/complete-profile` | Buat business + profil setelah signUp | Login |
| GET | `/api/products` | Katalog + search/filter kategori | Login |
| GET | `/api/products/:id` | Detail produk + harga supplier | Login |
| GET | `/api/needs` | Kebutuhan milik business (atau semua untuk admin) | Login |
| POST | `/api/needs` | Simpan kebutuhan | Login |
| GET | `/api/group-orders` | Daftar group order yang diikuti | Login |
| GET | `/api/group-orders/:id` | Detail + item + approval + supplier | Peserta/admin |
| POST | `/api/agent/run` | Jalankan AI Agent | Login |
| POST | `/api/approvals/:id` | Approve/reject | Peserta |
| POST | `/api/group-orders/:id/finalize` | Finalisasi | Peserta |

Catatan:

- `GET /api/needs` untuk agent tidak diekspos ke frontend; agent memakai service internal dengan admin client.
- Approval memakai id approval, bukan `business_id` dari body, agar user tidak bisa menyetujui atas nama UMKM lain.
- Finalisasi tidak menerima harga/status dari frontend.

Validasi utama:

- `quantity`: integer, 1..1.000.000.
- `product_id`, `group_order_id`, `approval_id`: UUID valid.
- `rejection_reason`: wajib 1..500 karakter saat reject.
- Search/filter: string maksimal 100 karakter.
- Body maksimal 100 KB.

---

## 7. AI Agent

### 7.1 Loop

```text
instruksi user
   │
   ▼
Gemini generateContent (tools terdaftar)
   │
   ├─ ada functionCalls? ──▶ backend jalankan tool ──▶ kirim functionResponse ──▶ ulang
   │
   └─ tidak ada ──▶ ringkasan + draft
```

Batas: maksimal 8 langkah tool call, timeout 60 detik, satu request agent pada satu waktu per user (cukup untuk MVP). Jika batas tercapai, kembalikan pesan bahwa proses dihentikan dan minta instruksi lebih spesifik.

### 7.2 Tools

| Tool | Input | Output | Aturan |
|---|---|---|---|
| `get_business_needs` | `status?`, `product_id?`, `category?` | Daftar business, produk, jumlah, spesifikasi | Baca database; tanpa data pribadi berlebih |
| `find_matching_products` | `need_ids[]` atau `category`, `size`, `material` | Produk yang cocok + alasan kecocokan | Cocokkan kategori, ukuran, material, satuan; bukan hanya nama |
| `calculate_group_order` | `product_id`, `need_ids[]` | Total quantity, peserta, jumlah per UMKM | Hanya need yang kompatibel; hitung di backend |
| `compare_supplier_prices` | `product_id`, `total_quantity` | Supplier, harga/unit, min quantity, total | Hanya dari `supplier_prices`; tanpa karangan |
| `create_order_draft` | `product_id`, `need_ids[]`, `supplier_id` | group_order + items + approvals pending | Backend menghitung ulang semua harga; status `pending_approval` |
| `submit_approved_order` | `group_order_id` | Status finalisasi / penolakan | Validasi ulang approval lengkap; tidak bisa dipaksa |

Prinsip penting: input tool tidak memuat harga, total, atau status yang dipercaya. Backend selalu menghitung ulang dari database.

### 7.3 Transparansi

Response `/api/agent/run`:

```json
{
  "summary": "Kebutuhan 3 UMKM digabung menjadi 500 gelas...",
  "steps": [
    { "tool": "get_business_needs", "status": "done", "summary": "3 UMKM, 500 unit" },
    { "tool": "find_matching_products", "status": "done", "summary": "Cocok: Gelas PET 16 oz" },
    { "tool": "compare_supplier_prices", "status": "done", "summary": "Harga terbaik Rp800/unit" },
    { "tool": "create_order_draft", "status": "done", "summary": "Draft GO-... dibuat" }
  ],
  "groupOrderId": "..."
}
```

Tidak ada chain-of-thought, prompt internal, atau token mentah. Hanya ringkasan tindakan dan sumber data.

Shortcut MVP: response sinkron, bukan streaming. Frontend menampilkan langkah setelah response diterima (dengan loading state). Jika demo membutuhkan progres real-time, tingkatkan ke SSE.

### 7.4 Penanganan gagal

| Kondisi | Perilaku |
|---|---|
| Tidak ada kebutuhan cocok | Agent menjelaskan dan menyarankan produk terdekat |
| Total di bawah minimum | Tampilkan alternatif; tidak membuat draft |
| Tidak ada harga supplier | Tidak membuat draft; laporkan |
| Approval belum lengkap | `submit_approved_order` menolak dengan alasan |
| Tool error | Langkah ditandai gagal; agent merangkum; tidak mengarang hasil |
| Model/API error | HTTP 502 dengan pesan ramah; detail hanya di log server |

---

## 8. Aturan Bisnis

### 8.1 Pencocokan produk

Kecocokan ditentukan backend dengan membandingkan (case-insensitive, trim):

1. `category` sama.
2. `size` sama.
3. `material` sama.
4. `unit` sama.

Nama produk tidak menjadi dasar utama. `specification_snapshot` menyimpan nilai saat kebutuhan dibuat agar perubahan katalog tidak mengubah kebutuhan lama secara diam-diam.

### 8.2 Harga

1. Jumlahkan quantity need yang kompatibel.
2. Cari baris `supplier_prices` dengan `min_quantity <= total <= max_quantity`.
3. Jika ada beberapa supplier, pilih harga unit terendah; jika seri, pilih supplier dengan minimum quantity terendah.
4. `total_amount = total_quantity * unit_price`.
5. `subtotal` per UMKM = quantity UMKM × unit_price.
6. Jumlah semua subtotal harus sama dengan total amount (integer, tanpa pembulatan).

Jika total di bawah tier minimum: tampilkan tier terdekat dan selisih quantity; jangan memaksa draft. Tier di atas 599 mengikuti keputusan Phase 3.

### 8.3 State machine

```text
draft ──▶ pending_approval ──▶ approved ──▶ finalized
                 │
                 ├──▶ rejected ──▶ needs_revision ──▶ pending_approval (draft baru)
                 │
                 └──▶ (tetap pending selama ada yang pending)
```

Aturan:

- Draft yang sudah `approved` tidak boleh diubah diam-diam.
- Perubahan penting (harga, jumlah, supplier, peserta) membuat draft baru dan approval baru.
- Reject menyimpan alasan dan `responded_at`.
- Finalisasi hanya lewat RPC dengan validasi lengkap.

---

## 9. Keamanan

- Gemini key dan service role key hanya di `server/.env`; `.env` masuk `.gitignore`.
- Frontend hanya memakai anon key.
- Semua input divalidasi Zod di server.
- Approval dicek terhadap `business_id` user; bukan dari body.
- Finalisasi dicek ulang di backend dan di fungsi database.
- RLS aktif pada semua tabel.
- CORS dibatasi ke origin frontend.
- Endpoint agent dibatasi per user dan dibatasi langkahnya untuk mencegah penyalahgunaan kuota.
- Error server tidak membocorkan stack trace ke client.
- Data supplier dan harga adalah data simulasi; tidak ada data pribadi nyata.

---

## 10. Deployment (rencana)

| Komponen | Rencana | Catatan |
|---|---|---|
| Frontend | Hosting statis free tier (Vercel/Netlify/Cloudflare Pages) | Perlu verifikasi free tier tanpa kartu |
| Backend | Hosting Node free tier | Perlu verifikasi; waspada cold start |
| Database | Supabase Free | Batas project dan kuota |
| AI | Gemini free tier | Batas rate limit; verifikasi saat Phase 6 |

Environment production diisi lewat dashboard penyedia. URL frontend production ditambahkan ke `CLIENT_ORIGIN`. Health check dipakai untuk memantau backend.

---

## 11. Keputusan Terbuka

1. Reinstall skill UI UX Pro Max (butuh persetujuan).
2. Cakupan halaman admin.
3. Tier harga di atas 599 unit.
4. Status `finalized` vs memakai `approved` sebagai status final.
5. Nonaktifkan email confirmation Supabase untuk demo.
6. Gambar produk: lokal/netral atau aset dari Anda.
7. Provider deployment free tier tanpa kartu.
8. Streaming agent (SSE) atau response sinkron untuk MVP.

Keputusan ini dicatat di `implementation-plan.md` bagian 10 dan akan diselesaikan sebelum phase terkait.

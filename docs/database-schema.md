# Database Schema — Himpun

**Status:** Phase 3 — SQL migration, RLS, dan seed siap; tervalidasi lokal (PGlite). Eksekusi dan verifikasi di project Supabase menunggu langkah manual pemilik proyek.
**Tanggal:** 21 Desember 2026
**Referensi:** `PRD.md` bagian 8, `implementation-plan.md` Phase 3, `docs/architecture.md` bagian 5

---

## 1. File Database

| File | Fungsi |
|---|---|
| `supabase/migrations/20261221000001_himpun_schema.sql` | Membuat 9 tabel, 13 foreign key, constraint, index, trigger `updated_at`, helper RLS, policy RLS, hak akses role, dan fungsi `finalize_group_order(uuid)`. |
| `supabase/seed.sql` | Mengisi data demo fiktif: 3 akun UMKM, 8 produk kemasan, 3 supplier simulasi, 62 harga bertingkat, 10 kebutuhan, 2 group order, 6 item, dan 6 approval. |

Migration dijalankan **sekali** (tidak idempotent). Seed aman dijalankan ulang (upsert / `not exists`).

---

## 2. Entity Relationship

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
                           ▼                    ▼
                    group_order_items ─────▶ group_orders
                           │                    │
                           ▼                    │ 1:N
                       businesses           approvals
```

Relasi foreign key:

| Dari | Ke | On delete |
|---|---|---|
| `users.id` | `auth.users.id` | cascade |
| `users.business_id` | `businesses.id` | restrict |
| `supplier_prices.supplier_id` | `suppliers.id` | cascade |
| `supplier_prices.product_id` | `products.id` | cascade |
| `group_orders.supplier_id` | `suppliers.id` | restrict |
| `purchase_needs.business_id` | `businesses.id` | cascade |
| `purchase_needs.product_id` | `products.id` | restrict |
| `purchase_needs.group_order_id` | `group_orders.id` | restrict |
| `group_order_items.group_order_id` | `group_orders.id` | cascade |
| `group_order_items.business_id` | `businesses.id` | restrict |
| `group_order_items.product_id` | `products.id` | restrict |
| `approvals.group_order_id` | `group_orders.id` | cascade |
| `approvals.business_id` | `businesses.id` | restrict |

---

## 3. Tabel

Semua tabel memakai `uuid` primary key `default gen_random_uuid()`. Uang disimpan sebagai integer rupiah. Timestamp memakai `timestamptz default now()`.

### 3.1 `businesses`

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | uuid | PK |
| `name` | text | not null, panjang 1–120 |
| `owner_name` | text | not null, panjang 1–120 |
| `business_type` | text | not null, panjang 1–80 |
| `address` | text | null |
| `created_at` | timestamptz | not null, default `now()` |
| `updated_at` | timestamptz | not null, default `now()`, diisi trigger |

Index: `businesses_name_idx (name)`.

### 3.2 `users`

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | uuid | PK, FK → `auth.users(id)` on delete cascade |
| `business_id` | uuid | not null, FK → `businesses(id)` on delete restrict |
| `full_name` | text | not null, panjang 1–120 |
| `email` | text | not null, unique, tidak kosong |
| `role` | text | not null, default `'owner'`, check `owner` / `admin` |
| `created_at` | timestamptz | not null, default `now()` |
| `updated_at` | timestamptz | not null, default `now()`, diisi trigger |

Index: `users_business_id_idx (business_id)`.

### 3.3 `products`

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | uuid | PK |
| `name` | text | not null, panjang 1–160 |
| `category` | text | not null, tidak kosong |
| `description` | text | null |
| `size` | text | null |
| `material` | text | null |
| `unit` | text | not null, default `'pcs'`, tidak kosong |
| `image_url` | text | null |
| `created_at` | timestamptz | not null, default `now()` |
| `updated_at` | timestamptz | not null, default `now()`, diisi trigger |

Index: `products_category_idx (category)`.

### 3.4 `suppliers`

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | uuid | PK |
| `name` | text | not null, unique, panjang 1–160 |
| `description` | text | null |
| `created_at` | timestamptz | not null, default `now()` |
| `updated_at` | timestamptz | not null, default `now()`, diisi trigger |

### 3.5 `supplier_prices`

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | uuid | PK |
| `supplier_id` | uuid | not null, FK → `suppliers(id)` on delete cascade |
| `product_id` | uuid | not null, FK → `products(id)` on delete cascade |
| `min_quantity` | integer | not null, > 0 |
| `max_quantity` | integer | not null, >= `min_quantity` |
| `unit_price` | integer | not null, >= 0 |
| `created_at` | timestamptz | not null, default `now()` |
| `updated_at` | timestamptz | not null, default `now()`, diisi trigger |

Unique: `supplier_prices_unique_tier (supplier_id, product_id, min_quantity)`.
Index: `supplier_prices_product_tier_idx (product_id, min_quantity)`, `supplier_prices_supplier_id_idx (supplier_id)`.

### 3.6 `purchase_needs`

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | uuid | PK |
| `business_id` | uuid | not null, FK → `businesses(id)` on delete cascade |
| `product_id` | uuid | not null, FK → `products(id)` on delete restrict |
| `quantity` | integer | not null, 1–1.000.000 |
| `specification_snapshot` | jsonb | not null, harus object |
| `note` | text | not null, default `''`, maksimal 500 karakter |
| `status` | text | not null, default `'open'`, check `open` / `matched` / `drafted` / `cancelled` |
| `group_order_id` | uuid | null, FK → `group_orders(id)` on delete restrict |
| `created_at` | timestamptz | not null, default `now()` |
| `updated_at` | timestamptz | not null, default `now()`, diisi trigger |

Constraint: `purchase_needs_drafted_requires_order` — status `drafted` wajib memiliki `group_order_id`.
Index: `purchase_needs_business_id_idx (business_id)`, `purchase_needs_product_status_idx (product_id, status)`, `purchase_needs_group_order_id_idx (group_order_id)`.

### 3.7 `group_orders`

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | uuid | PK |
| `order_number` | text | not null, unique, tidak kosong |
| `status` | text | not null, default `'draft'`, check `draft` / `pending_approval` / `approved` / `rejected` / `needs_revision` / `finalized` |
| `total_quantity` | integer | not null, > 0 |
| `total_amount` | integer | not null, >= 0 |
| `supplier_id` | uuid | not null, FK → `suppliers(id)` on delete restrict |
| `recommendation` | text | null |
| `created_at` | timestamptz | not null, default `now()` |
| `updated_at` | timestamptz | not null, default `now()`, diisi trigger |

Index: `group_orders_supplier_id_idx (supplier_id)`, `group_orders_status_idx (status)`, `group_orders_created_at_idx (created_at desc)`.

### 3.8 `group_order_items`

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | uuid | PK |
| `group_order_id` | uuid | not null, FK → `group_orders(id)` on delete cascade |
| `business_id` | uuid | not null, FK → `businesses(id)` on delete restrict |
| `product_id` | uuid | not null, FK → `products(id)` on delete restrict |
| `quantity` | integer | not null, > 0 |
| `unit_price` | integer | not null, >= 0 |
| `subtotal` | integer | not null, >= 0 |
| `created_at` | timestamptz | not null, default `now()` |

Unique: `group_order_items_unique_participant (group_order_id, business_id, product_id)`.
Check: `group_order_items_subtotal_matches (subtotal = quantity * unit_price)`.
Index: `group_order_items_business_id_idx (business_id)`, `group_order_items_product_id_idx (product_id)`.

### 3.9 `approvals`

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | uuid | PK |
| `group_order_id` | uuid | not null, FK → `group_orders(id)` on delete cascade |
| `business_id` | uuid | not null, FK → `businesses(id)` on delete restrict |
| `status` | text | not null, default `'pending'`, check `pending` / `approved` / `rejected` |
| `rejection_reason` | text | null; wajib 1–500 karakter jika `rejected` |
| `responded_at` | timestamptz | null; wajib jika `approved`/`rejected`, wajib null jika `pending` |
| `created_at` | timestamptz | not null, default `now()` |
| `updated_at` | timestamptz | not null, default `now()`, diisi trigger |

Unique: `approvals_unique_business (group_order_id, business_id)`.
Constraint: `approvals_response_consistency` — konsistensi `status`, `responded_at`, dan `rejection_reason`.
Index: `approvals_business_id_idx (business_id)`, `approvals_status_idx (status)`.

### 3.10 Trigger `updated_at`

Fungsi `public.set_updated_at()` dipasang sebagai trigger `before update` pada 8 tabel: `businesses`, `users`, `products`, `suppliers`, `supplier_prices`, `purchase_needs`, `group_orders`, `approvals`. `group_order_items` tidak memiliki `updated_at`.

---

## 4. Row Level Security (RLS)

RLS aktif pada seluruh 9 tabel. Semua policy hanya untuk role `authenticated`; role `anon` tidak diberi akses tabel sama sekali.

### 4.1 Helper

Schema `private` (tidak diekspos lewat API) berisi fungsi `security definer` dengan `search_path = ''`:

- `private.current_business_id()` — `business_id` milik user yang sedang login.
- `private.is_admin()` — apakah user memiliki role `admin`.
- `private.is_group_order_participant(order_id)` — apakah business user ikut di `group_order_items` atau `approvals` order tersebut.

Execute helper diberikan ke `authenticated`; `public` dicabut.

### 4.2 Matrix policy

| Tabel | Owner UMKM (`authenticated`) | Admin (`authenticated` dengan role `admin`) |
|---|---|---|
| `businesses` | select milik sendiri | select/insert/update/delete semua |
| `users` | select profil sendiri | select/insert/update/delete semua |
| `products` | select semua | select/insert/update/delete semua |
| `suppliers` | select semua | select/insert/update/delete semua |
| `supplier_prices` | select semua | select/insert/update/delete semua |
| `purchase_needs` | select milik business sendiri | select/insert/update/delete semua |
| `group_orders` | select jika peserta order | select/insert/update/delete semua |
| `group_order_items` | select item business sendiri atau item order yang diikuti | select/insert/update/delete semua |
| `approvals` | select milik business sendiri | select/insert/update/delete semua |

Catatan:

- Owner UMKM tidak memiliki policy tulis. Semua mutasi aplikasi lewat backend memakai `service_role` setelah validasi.
- `service_role` memiliki hak penuh dan atribut bypass RLS; key ini hanya boleh ada di `server/.env` (Phase 4).
- `anon` dicabut seluruh hak tabel (`select`, `insert`, `update`, `delete`).

### 4.3 Fungsi `public.finalize_group_order(order_id uuid)`

- `security definer`, `search_path = ''`, execute hanya untuk `service_role` (dicabut dari `public`, `anon`, `authenticated`).
- Mengunci baris `group_orders` (`for update`), lalu memvalidasi:
  1. Order ada (`GROUP_ORDER_NOT_FOUND`).
  2. Status harus `approved` (`GROUP_ORDER_NOT_APPROVED`).
  3. Order memiliki minimal satu item (`GROUP_ORDER_EMPTY`).
  4. Total quantity dan total amount order sama dengan jumlah item (`GROUP_ORDER_TOTALS_MISMATCH`).
  5. Setiap business peserta memiliki approval `approved` dan tidak ada approval `pending`/`rejected` (`APPROVALS_INCOMPLETE`).
- Jika lolos, status diubah menjadi `finalized` dan baris order dikembalikan sebagai `jsonb`.

---

## 5. Seed Data Demo (Fiktif)

Semua nama UMKM, supplier, produk, dan harga adalah **data fiktif/simulasi** untuk demonstrasi, bukan data supplier nyata.

### 5.1 Akun demo

Password akun demo: `demo1234` (kredensial demonstrasi, bukan rahasia produksi). Seed membuat baris `auth.users` (email terkonfirmasi, bcrypt) dan `auth.identities` sehingga akun dapat login.

| Email | Nama | UMKM | Role |
|---|---|---|---|
| `kopi.senja@demo.local` | Rina Pratama | Kopi Senja | owner |
| `kopi.pagi@demo.local` | Dimas Saputra | Kopi Pagi | owner |
| `kopi.kita@demo.local` | Sari Lestari | Kopi Kita | owner |

Belum ada akun admin di seed; role admin dapat diberikan lewat update `public.users.role = 'admin'` (hanya lewat SQL/backend).

### 5.2 Katalog, supplier, dan harga

- 8 produk: Gelas Plastik PET 16 oz, Gelas Plastik PP 12 oz, Gelas Plastik PET 22 oz, Flat Lid Gelas 72 mm, Dome Lid Gelas 72 mm, Paper Bag Kraft Sedang, Cup Holder 2 Lubang, Kemasan Makanan Kotak 750 ml.
- 3 supplier simulasi: CV Kemasan Nusantara, PT Sumber Kemasan, Toko Kemasan Jaya.
- 62 baris `supplier_prices` dengan tier 100–199, 200–399, 400–599 unit (tidak semua supplier memiliki semua tier).

### 5.3 Skenario demo

- 3 kebutuhan `open` Gelas Plastik PET 16 oz: Kopi Senja 100 pcs, Kopi Pagi 150 pcs, Kopi Kita 250 pcs → total **500 pcs**.
- Harga terbaik untuk 500 pcs: **Rp800/pcs** dari CV Kemasan Nusantara (tier 400–599) → total **Rp400.000**.
- `GO-2026-002` — Flat Lid Gelas 72 mm, 500 pcs @ Rp300 = Rp150.000, status `pending_approval`, 2 dari 3 peserta `approved` (Kopi Senja `pending`). 3 kebutuhan `drafted` tertaut ke order ini.
- `GO-2026-001` — Paper Bag Kraft Sedang, 400 pcs @ Rp1.020 = Rp408.000, status `finalized`, 3 peserta `approved`.
- Total kebutuhan: 10 baris (7 `open`, 3 `drafted`).

---

## 6. Cara Menerapkan ke Supabase

Supabase CLI, Docker, dan `psql` tidak tersedia di lingkungan pengembangan ini, sehingga perubahan belum diterapkan ke project remote. Jalankan melalui Supabase SQL Editor:

1. Buka Supabase Dashboard → **SQL Editor** → **New query**.
2. Salin seluruh isi `supabase/migrations/20261221000001_himpun_schema.sql`, lalu **Run**.
3. Buat query baru, salin seluruh isi `supabase/seed.sql`, lalu **Run**.
4. Jalankan query verifikasi di bagian 7.
5. Cek **Authentication → Users**: harus ada 3 akun `@demo.local` dengan email terkonfirmasi.

Jika project Supabase sudah memiliki tabel dengan nama yang sama, migration akan gagal; pastikan project masih bersih sebelum menjalankannya.

---

## 7. Query Verifikasi

```sql
-- 1. Tabel dan status RLS (harus 9 tabel, rowsecurity = true semua)
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

-- 2. Jumlah policy (harus 2 per tabel)
select tablename, count(*) as jumlah_policy
from pg_policies
where schemaname = 'public'
group by tablename
order by tablename;

-- 3. Jumlah foreign key (harus 13)
select count(*) as jumlah_fk
from pg_constraint
where contype = 'f' and connamespace = 'public'::regnamespace;

-- 4. Jumlah data seed
select
  (select count(*) from public.businesses) as businesses,
  (select count(*) from public.users) as users,
  (select count(*) from public.products) as products,
  (select count(*) from public.suppliers) as suppliers,
  (select count(*) from public.supplier_prices) as supplier_prices,
  (select count(*) from public.purchase_needs) as purchase_needs,
  (select count(*) from public.group_orders) as group_orders,
  (select count(*) from public.group_order_items) as group_order_items,
  (select count(*) from public.approvals) as approvals,
  (select count(*) from auth.users where email like '%@demo.local') as auth_demo_users;

-- 5. Skenario 500 gelas PET 16 oz
select coalesce(sum(quantity), 0) as total_kebutuhan
from public.purchase_needs
where product_id = 'c0000000-0000-4000-8000-000000000001'
  and status = 'open';

select sp.unit_price, sp.min_quantity, sp.max_quantity, s.name as supplier
from public.supplier_prices sp
join public.suppliers s on s.id = sp.supplier_id
where sp.product_id = 'c0000000-0000-4000-8000-000000000001'
  and 500 between sp.min_quantity and sp.max_quantity
order by sp.unit_price
limit 1;
```

Hasil yang diharapkan: 9 tabel dengan `rowsecurity = true`, 18 policy, 13 foreign key, counts `3/3/8/3/62/10/2/6/6/3`, total kebutuhan `500`, dan harga terbaik `800` dari `CV Kemasan Nusantara`.

Uji isolasi RLS (SQL Editor berjalan sebagai `postgres` yang melewati RLS, jadi gunakan blok transaksi berikut):

```sql
begin;
set local role authenticated;
set local request.jwt.claim.sub = 'a0000000-0000-4000-8000-000000000001';

select count(*) as businesses_terlihat from public.businesses;   -- 1
select count(*) as needs_terlihat from public.purchase_needs;    -- 3
select count(*) as approvals_terlihat from public.approvals;    -- 2
select count(*) as produk_terlihat from public.products;        -- 8

rollback;
```

---

## 8. Validasi Lokal

Validasi dilakukan di luar repo memakai `@electric-sql/pglite@0.6.3` (PostgreSQL WASM) dengan shim Supabase: schema `auth`, tabel `auth.users`/`auth.identities`, fungsi `auth.uid()`, role `anon`/`authenticated`/`service_role`, dan ekstensi `pgcrypto` di schema `extensions`. Ini **bukan** verifikasi terhadap project Supabase remote.

Hasil: seluruh pemeriksaan lulus.

- Migration berhasil diterapkan; seed berhasil dijalankan dua kali tanpa duplikasi.
- 9 tabel, RLS aktif, 18 policy, 13 foreign key, 15 index tambahan, 8 trigger `updated_at`.
- Constraint diuji: unique tier, `max_quantity >= min_quantity`, `subtotal = quantity * unit_price`, `drafted` wajib `group_order_id`, quantity tidak valid, foreign key, konsistensi approval, trigger `updated_at`, dan cascade delete.
- RLS owner: hanya melihat UMKM, profil, kebutuhan, dan approval sendiri; katalog dapat dibaca; mutasi ditolak.
- RLS isolasi: UMKM non-peserta tidak melihat data UMKM lain, group order, item, atau approval.
- RLS admin: dapat membaca semua data dan mengubah katalog.
- `anon` ditolak pada tabel; `authenticated` ditolak memanggil `finalize_group_order`.
- `service_role` melewati RLS; `finalize_group_order` berhasil saat semua approval lengkap dan menolak status belum `approved`, order tidak ada, approval belum lengkap, total tidak cocok, dan order tanpa item.
- Build/typecheck: `server` `npm run build` lulus; `client` `npm run build` dan `npm run lint` lulus; `npm run test:pricing` lulus.

---

## 9. Keputusan Terbuka & Langkah Manual

1. Jalankan migration dan seed melalui SQL Editor sesuai bagian 6, lalu jalankan query verifikasi bagian 7.
2. Verifikasi 3 akun demo muncul di Authentication → Users dan dapat login.
3. Untuk alur register demo, nonaktifkan konfirmasi email di Supabase Auth (keputusan #5 `implementation-plan.md`).
4. Phase 4 membutuhkan `SUPABASE_SERVICE_ROLE_KEY` di `server/.env` (diisi sendiri oleh pemilik proyek, jangan dikirim lewat chat). Saat ini `server/.env` berisi `SUPABASE_URL` dan `SUPABASE_PUBLISHABLE_KEY`; nama variabel di `.env.example` masih `SUPABASE_ANON_KEY`/`SUPABASE_SERVICE_ROLE_KEY` dan perlu diselaraskan saat Phase 4. Frontend `client/.env` juga belum dibuat.
5. Keputusan #7 `implementation-plan.md` sudah diputuskan: untuk jumlah di atas 599 unit, tampilkan pesan "Hubungi supplier" tanpa menambah tier; backend dan AI agent tidak boleh mengarang harga di luar rentang 100–599 unit dan mengarahkan pengguna untuk negosiasi langsung dengan supplier. Data dan seed tetap mencakup tier 100–599 unit.
6. `.gitignore` mengabaikan `*.md`, sehingga file ini tidak muncul di `git status`; gunakan `git add -f docs/database-schema.md` jika ingin menyimpannya di Git. Folder `supabase/` terdeteksi sebagai file baru yang belum di-commit.

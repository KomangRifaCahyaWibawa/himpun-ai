# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# BELANJABARENG AI
### AI Procurement Agent for Small Businesses

**Tagline:** Small Businesses, Bigger Buying Power.

**Project Type:** Web Application  
**Competition:** Tech League 2026 — Software Development  
**Development Approach:** AI-Assisted Development / Vibe Coding  
**Target:** MVP (Minimum Viable Product)  
**Budget:** Rp0 (mengutamakan layanan gratis)

---

# 1. PROJECT OVERVIEW

## 1.1 Project Description

BelanjaBareng AI adalah aplikasi web yang membantu UMKM melakukan pembelian produk secara kolektif untuk mendapatkan potensi harga grosir yang lebih murah.

Permasalahan yang ingin diselesaikan adalah UMKM sering membeli barang dalam jumlah kecil sehingga tidak mendapatkan harga grosir. Padahal, beberapa UMKM mungkin membutuhkan produk yang sama.

BelanjaBareng AI memungkinkan beberapa UMKM menggabungkan kebutuhan pembelian mereka. AI Agent akan membantu menganalisis kebutuhan, mencocokkan spesifikasi produk, menghitung total pembelian, membandingkan harga supplier, dan membuat rancangan pesanan bersama.

Setiap pemilik UMKM tetap memiliki kendali atas keputusan pembelian melalui sistem Human Approval. AI tidak boleh menyelesaikan pesanan tanpa persetujuan manusia.

## 1.2 Project Goals

Tujuan utama proyek:

1. Membantu UMKM menggabungkan kebutuhan pembelian.
2. Membantu UMKM mendapatkan potensi harga grosir.
3. Mengurangi proses pengadaan barang yang dilakukan secara manual.
4. Menggunakan AI Agent untuk menjalankan tugas melalui tools yang terhubung dengan backend dan database.
5. Menerapkan kolaborasi manusia dan AI melalui sistem persetujuan.
6. Membuat MVP yang benar-benar berfungsi dan dapat didemonstrasikan dalam kompetisi.

## 1.3 Target Users

Target pengguna awal:

- Pemilik kedai kopi.
- Pemilik usaha minuman.
- UMKM yang membutuhkan produk kemasan.

Fokus produk pada tahap MVP adalah UMKM kedai kopi dan usaha minuman.

## 1.4 Main Use Case

Contoh:

Terdapat tiga UMKM:

| UMKM | Kebutuhan |
|---|---:|
| Kopi Senja | 100 gelas |
| Kopi Pagi | 150 gelas |
| Kopi Kita | 250 gelas |
| Total | 500 gelas |

Jika membeli secara terpisah, masing-masing UMKM mungkin mendapatkan harga yang lebih tinggi.

Dengan BelanjaBareng AI, kebutuhan tersebut dapat digabungkan menjadi 500 gelas. Sistem kemudian memeriksa harga berdasarkan data supplier dan membuat rancangan pembelian bersama.

---

# 2. DESIGN DIRECTION & VISUAL IDENTITY

Bagian ini merupakan pedoman desain utama. Seluruh halaman harus mengikuti identitas visual yang sama.

## 2.1 Design Concept

**Design Style:** Modern Minimalist + Modern SaaS Dashboard.

Karakter visual:

- Profesional.
- Bersih dan modern.
- Terstruktur.
- Mudah digunakan.
- Informatif tanpa terlihat terlalu ramai.
- Memiliki identitas visual yang kuat.
- Terlihat seperti produk SaaS sungguhan, bukan template hasil AI.

Jangan membuat desain yang terlalu futuristik atau penuh dekorasi.

## 2.2 Color Palette

Gunakan warna berikut sebagai fondasi desain:

| Elemen | Warna | Hex |
|---|---|---|
| Primary | Forest Green | #166534 |
| Primary Dark | Deep Green | #14532D |
| Primary Light | Soft Green | #DCFCE7 |
| Secondary | Emerald | #059669 |
| Background | Off White | #F8FAF8 |
| Surface | White | #FFFFFF |
| Main Text | Charcoal | #1F2937 |
| Secondary Text | Gray | #6B7280 |
| Border | Light Gray | #E5E7EB |
| Success | Green | #16A34A |
| Warning | Amber | #D97706 |
| Danger | Red | #DC2626 |

Ketentuan:

- Gunakan forest green sebagai warna identitas utama.
- Gunakan emerald hanya sebagai warna pendukung.
- Background harus terang dan nyaman dilihat.
- Hindari penggunaan warna hijau pada seluruh elemen sekaligus.
- Gunakan warna status secara konsisten.
- Pastikan teks memiliki kontras yang baik.

## 2.3 Typography

Gunakan font utama:

**Plus Jakarta Sans**

Penggunaan:

- Heading: Plus Jakarta Sans Bold/SemiBold.
- Body: Plus Jakarta Sans Regular.
- Button: Plus Jakarta Sans Medium/SemiBold.
- Data dan angka: gunakan bobot yang jelas dan mudah dibaca.

Jangan menggunakan terlalu banyak variasi font.

## 2.4 UI Principles

1. Gunakan whitespace yang cukup.
2. Buat hierarki informasi yang jelas.
3. Gunakan ukuran dan ketebalan teks secara konsisten.
4. Hindari card berlebihan.
5. Gunakan border tipis dan shadow yang sangat halus jika diperlukan.
6. Gunakan radius secara konsisten, tidak terlalu bulat.
7. Gunakan Lucide Icons untuk ikon.
8. Setiap tombol harus memiliki fungsi yang jelas.
9. Gunakan tabel untuk data yang lebih mudah dibandingkan dalam bentuk tabel.
10. Gunakan badge untuk status seperti Pending, Approved, dan Rejected.

## 2.5 Anti AI-Slop Rules

Ini merupakan aturan desain yang wajib dipatuhi.

DILARANG:

- Gradient ungu atau biru yang berlebihan.
- Glow effect pada hampir semua komponen.
- Glassmorphism berlebihan.
- Efek neon.
- Terlalu banyak animasi yang tidak memiliki tujuan.
- Menggunakan emoji sebagai pengganti ikon profesional.
- Menggunakan layout dashboard yang sepenuhnya terdiri dari card seragam.
- Membuat setiap section memiliki dekorasi yang sama.
- Menggunakan headline generik seperti "Revolutionizing Your Business with AI".
- Menambahkan elemen visual yang tidak memiliki fungsi.
- Membuat desain yang terlalu mirip template AI-generated.

WAJIB:

- Buat tampilan yang memiliki karakter dan identitas sendiri.
- Gunakan komposisi layout yang bervariasi sesuai kebutuhan informasi.
- Prioritaskan keterbacaan dan kemudahan penggunaan.
- Buat dashboard kaya informasi tetapi tetap terorganisasi.
- Gunakan animasi secara minimal dan fungsional.
- Pastikan desain terasa dibuat secara sengaja, bukan sekadar kumpulan komponen.

---

# 3. TECHNOLOGY STACK

Gunakan teknologi yang gratis dan sesuai untuk pengembangan MVP.

## 3.1 Frontend

- React
- Vite
- TypeScript
- Tailwind CSS
- Lucide React
- React Router

Catatan: Gunakan TypeScript agar struktur data dan komunikasi antarkomponen lebih mudah dipelihara.

## 3.2 Backend

- Node.js
- Express.js
- TypeScript

Backend bertugas menangani API, validasi, business logic, autentikasi, dan komunikasi dengan AI Agent.

## 3.3 Database

Gunakan Supabase dengan PostgreSQL.

Fungsi:

- Menyimpan akun pengguna.
- Menyimpan data UMKM.
- Menyimpan katalog produk.
- Menyimpan data supplier dan harga.
- Menyimpan kebutuhan pembelian.
- Menyimpan draft pesanan.
- Menyimpan persetujuan.

Gunakan Supabase Auth jika sesuai dengan kebutuhan autentikasi MVP.

## 3.4 AI Integration

Gunakan Gemini API Free Tier jika tersedia untuk akun dan model yang digunakan.

AI Agent harus mendukung:

- Tool calling.
- Multi-step task execution.
- Reasoning dan task decomposition.
- Penggunaan data dari backend.
- Human-in-the-loop approval.

Jangan mengasumsikan semua model atau akun memiliki kuota gratis yang sama. Periksa dokumentasi dan ketersediaan layanan sebelum integrasi.

## 3.5 Deployment

Prioritaskan layanan gratis yang sesuai dengan ketentuan kompetisi.

Pilihan awal:

- Frontend: layanan hosting frontend dengan free tier.
- Backend: layanan hosting Node.js dengan free tier.
- Database: Supabase Free.

Periksa batas penggunaan, ketentuan layanan, waktu tidur server, dan ketersediaan layanan sebelum deployment final.

## 3.6 Budget Constraint

Target biaya pengembangan adalah Rp0.

Aturan:

- Jangan mengaktifkan layanan berbayar.
- Jangan melakukan upgrade otomatis.
- Jangan memasukkan kartu pembayaran.
- Jangan menggunakan API berbayar tanpa persetujuan pemilik proyek.
- Gunakan dummy data untuk supplier dan harga.
- Gunakan free tier yang tersedia.
- Simpan seluruh API key di environment variable.
- Jangan pernah mengekspos API key ke frontend atau repository publik.

Jika layanan gratis tidak tersedia, berhenti dan laporkan alternatifnya sebelum mengubah stack.

---

# 4. PROJECT INITIALIZATION & ENVIRONMENT SETUP

PENTING: Proyek belum memiliki React, Vite, maupun Tailwind CSS.

OpenCode harus melakukan setup dari awal.

## 4.1 Initial Setup

Buat proyek baru dengan konfigurasi:

- React + Vite.
- TypeScript.
- Tailwind CSS.
- ESLint.
- Prettier jika diperlukan.
- Lucide React.
- React Router.

Gunakan npm sebagai package manager.

Jangan menggunakan pnpm atau yarn untuk proyek ini.

## 4.2 Tailwind CSS Setup

Gunakan versi Tailwind CSS yang stabil dan kompatibel dengan versi Vite yang dipilih.

Periksa dokumentasi resmi Tailwind CSS terlebih dahulu.

Jangan menggunakan tutorial konfigurasi versi lama secara sembarangan.

Pastikan Tailwind benar-benar berfungsi dengan membuat halaman uji sederhana dan memeriksa hasilnya.

## 4.3 Project Structure

Gunakan struktur yang terorganisasi dan mudah dipahami.

Contoh struktur frontend:

```text
belanjabareng-ai/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── layout/
│   │   │   └── shared/
│   │   │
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
│   │   │
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── routes/
│   │   ├── App.tsx
│   │   └── main.tsx
│   │
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── middleware/
│   │   ├── agents/
│   │   ├── tools/
│   │   ├── types/
│   │   └── index.ts
│   │
│   └── package.json
│
├── docs/
│   ├── architecture.md
│   ├── database-schema.md
│   └── api-documentation.md
│
├── .gitignore
├── README.md
└── PRD.md
```

Struktur tersebut merupakan panduan awal. Silakan menyesuaikan jika terdapat alasan teknis yang lebih baik, tetapi jangan membuat struktur terlalu kompleks.

---

# 5. USER ROLES

MVP memiliki dua jenis peran utama.

## 5.1 UMKM Owner

Pemilik usaha yang menggunakan platform.

Hak akses:

- Melihat dashboard.
- Melihat katalog produk.
- Mengirim kebutuhan pembelian.
- Melihat group order.
- Melihat analisis AI.
- Menyetujui atau menolak draft.
- Melihat riwayat pesanan.

## 5.2 Admin / Demo Administrator

Digunakan untuk kebutuhan pengelolaan dan demonstrasi MVP.

Hak akses:

- Mengelola katalog produk.
- Mengelola data supplier.
- Mengelola harga produk.
- Melihat data kebutuhan.
- Melihat seluruh pesanan.

Jangan membuat sistem role yang terlalu rumit.

---

# 6. MAIN APPLICATION PAGES

## 6.1 Landing Page

Tujuan: memperkenalkan BelanjaBareng AI.

Komponen:

- Navbar.
- Hero section.
- Penjelasan masalah.
- Cara kerja BelanjaBareng AI.
- Keunggulan utama.
- Penjelasan AI Agent.
- Call to Action.
- Footer.

Hero harus memiliki pesan yang jelas.

Contoh headline:

"Buy Together. Save Smarter."

Subheadline:

"Gabungkan kebutuhan pembelian UMKM dan temukan peluang harga grosir dengan bantuan AI."

Hindari terlalu banyak section dekoratif.

## 6.2 Login & Register

Pengguna dapat:

- Membuat akun.
- Login.
- Logout.

Data registrasi minimal:

- Nama pemilik.
- Nama UMKM.
- Email.
- Password.

Gunakan Supabase Auth jika memungkinkan.

Pastikan halaman memiliki validasi input dan pesan kesalahan yang jelas.

## 6.3 Dashboard

Dashboard merupakan halaman utama setelah login.

Informasi:

- Nama UMKM.
- Total kebutuhan aktif.
- Jumlah group order.
- Pesanan menunggu persetujuan.
- Riwayat pembelian.
- Aktivitas terbaru.

Tambahkan navigasi sidebar yang konsisten.

Dashboard harus informatif dan tidak sekadar berisi angka dekoratif.

## 6.4 Product Catalog

Menampilkan produk yang dapat dibeli bersama.

Kategori:

- Gelas plastik.
- Tutup gelas.
- Paper bag.
- Kemasan makanan.

Informasi produk:

- Nama produk.
- Gambar.
- Kategori.
- Ukuran.
- Bahan.
- Spesifikasi.
- Satuan.

Tambahkan fitur pencarian dan filter sederhana.

## 6.5 Submit Needs

Halaman untuk memasukkan kebutuhan pembelian.

Input:

- Produk.
- Jumlah kebutuhan.
- Spesifikasi.
- Catatan tambahan jika diperlukan.

Proses:

1. Pengguna memilih produk.
2. Mengisi jumlah.
3. Memeriksa spesifikasi.
4. Mengirim kebutuhan.
5. Sistem menyimpan data.
6. Pengguna melihat status kebutuhan.

## 6.6 AI Procurement Assistant

Halaman utama untuk berinteraksi dengan AI Agent.

Fitur:

- Input instruksi.
- Menampilkan proses analisis.
- Menampilkan hasil pemrosesan.
- Menampilkan produk yang cocok.
- Menampilkan jumlah kebutuhan.
- Menampilkan rekomendasi pembelian.
- Menampilkan draft pesanan.

AI Assistant tidak boleh hanya berupa chatbot biasa.

Antarmuka harus memperlihatkan tindakan yang dilakukan Agent, hasil tool calling, dan status setiap proses secara jelas.

Jangan menampilkan chain-of-thought internal AI. Cukup tampilkan ringkasan tindakan dan alasan yang dapat dipahami pengguna.

## 6.7 Group Buying Workspace

Menampilkan proses pembelian kolektif.

Informasi:

- Nomor group order.
- Produk.
- Jumlah total.
- Daftar UMKM peserta.
- Harga per unit.
- Supplier.
- Pembagian biaya.
- Status persetujuan.

Tambahkan ringkasan total pembelian.

## 6.8 Approval Page

Menampilkan draft yang perlu diperiksa oleh UMKM.

Informasi:

- Detail produk.
- Jumlah pesanan.
- Harga.
- Biaya masing-masing UMKM.
- Supplier.
- Daftar peserta.

Aksi:

- Approve.
- Reject.

Sebelum melakukan persetujuan, tampilkan konfirmasi yang jelas.

Jika pengguna menolak, minta alasan penolakan secara sederhana.

## 6.9 Order History

Menampilkan riwayat pembelian.

Informasi:

- Nomor pesanan.
- Produk.
- Tanggal.
- Jumlah.
- Total harga.
- Status.
- Peserta.

Tambahkan pencarian atau filter status jika diperlukan.

---

# 7. CORE USER FLOW

## 7.1 Main Flow

1. UMKM melakukan login.
2. UMKM membuka dashboard.
3. UMKM memasukkan kebutuhan produk.
4. Sistem menyimpan kebutuhan.
5. AI Agent mengambil kebutuhan dari beberapa UMKM.
6. AI Agent memeriksa kecocokan spesifikasi.
7. AI Agent menghitung total kebutuhan.
8. AI Agent membandingkan harga supplier.
9. AI Agent membuat draft pesanan.
10. Seluruh peserta memeriksa draft.
11. Setiap peserta memberikan persetujuan.
12. Backend memvalidasi semua persetujuan.
13. Jika persetujuan lengkap, pesanan dapat difinalisasi.
14. Sistem menyimpan pesanan yang disetujui.
15. Pengguna dapat melihat riwayat pesanan.

## 7.2 Rejection Flow

Jika salah satu UMKM menolak:

1. Sistem menyimpan status penolakan.
2. Draft tidak boleh difinalisasi.
3. Sistem menampilkan alasan penolakan.
4. Pesanan ditandai untuk ditinjau ulang.
5. Jika kebutuhan berubah, AI dapat membuat draft baru.
6. Draft baru memerlukan persetujuan ulang dari peserta yang terdampak, sesuai aturan sistem.

Jangan mengubah draft yang sudah disetujui secara diam-diam.

---

# 8. DATABASE DESIGN

Gunakan PostgreSQL melalui Supabase.

Tabel awal:

## 8.1 businesses

Menyimpan data UMKM.

Kolom:

- id
- name
- owner_name
- business_type
- address
- created_at

## 8.2 users

Menyimpan profil pengguna yang terhubung dengan Supabase Auth.

Kolom:

- id
- business_id
- full_name
- email
- role
- created_at

## 8.3 products

Menyimpan katalog produk.

Kolom:

- id
- name
- category
- description
- size
- material
- unit
- image_url
- created_at

## 8.4 suppliers

Menyimpan data supplier simulasi.

Kolom:

- id
- name
- description
- created_at

## 8.5 supplier_prices

Menyimpan harga produk dari supplier.

Kolom:

- id
- supplier_id
- product_id
- min_quantity
- max_quantity
- unit_price
- updated_at

## 8.6 purchase_needs

Menyimpan kebutuhan pembelian UMKM.

Kolom:

- id
- business_id
- product_id
- quantity
- specification_snapshot
- status
- created_at

## 8.7 group_orders

Menyimpan data pesanan kolektif.

Kolom:

- id
- order_number
- status
- total_quantity
- total_amount
- supplier_id
- created_at
- updated_at

## 8.8 group_order_items

Menyimpan detail produk dan kontribusi peserta dalam pesanan.

Kolom:

- id
- group_order_id
- business_id
- product_id
- quantity
- unit_price
- subtotal

## 8.9 approvals

Menyimpan persetujuan setiap UMKM.

Kolom:

- id
- group_order_id
- business_id
- status
- rejection_reason
- responded_at
- created_at

Pastikan setiap relasi memiliki foreign key yang sesuai.

Gunakan Row Level Security (RLS) pada Supabase agar pengguna hanya dapat mengakses data yang memang menjadi haknya.

Periksa kembali desain database sebelum membuat migration.

---

# 9. BACKEND & API REQUIREMENTS

Gunakan Express.js dengan TypeScript.

Backend bertanggung jawab atas:

- Validasi input.
- Autentikasi dan otorisasi.
- Business logic.
- Komunikasi dengan database.
- Integrasi Gemini API.
- Eksekusi tools.
- Validasi persetujuan.
- Finalisasi pesanan.

Contoh endpoint:

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/products | Mengambil katalog |
| GET | /api/products/:id | Detail produk |
| POST | /api/needs | Membuat kebutuhan |
| GET | /api/needs | Mengambil kebutuhan |
| GET | /api/group-orders | Daftar pesanan |
| GET | /api/group-orders/:id | Detail pesanan |
| POST | /api/agent/run | Menjalankan AI Agent |
| POST | /api/approvals | Menyimpan persetujuan |
| POST | /api/group-orders/:id/finalize | Finalisasi pesanan |

Gunakan validasi server-side untuk semua data penting.

Jangan mempercayai data harga atau status approval yang dikirim langsung dari frontend.

---

# 10. AI AGENT ARCHITECTURE

Bagian ini merupakan komponen paling penting untuk memenuhi tema kompetisi.

## 10.1 Agent Responsibilities

AI Agent harus dapat:

1. Memahami instruksi pengguna.
2. Mengidentifikasi tugas yang perlu dilakukan.
3. Mengambil data melalui tools.
4. Memeriksa kecocokan produk.
5. Menggabungkan kebutuhan.
6. Meminta data harga supplier.
7. Menyiapkan draft pesanan.
8. Menjelaskan ringkasan hasil kepada pengguna.

## 10.2 Agent Tools

Buat tools berikut:

### get_business_needs

Mengambil kebutuhan pembelian dari database.

Input:
- Filter status.
- Produk atau kategori jika diperlukan.

Output:
- Daftar UMKM.
- Produk.
- Jumlah.
- Spesifikasi.

### find_matching_products

Mencari produk dengan spesifikasi yang cocok.

Periksa:
- Ukuran.
- Material.
- Kategori.
- Spesifikasi lain yang relevan.

Jangan mencocokkan produk hanya berdasarkan nama.

### calculate_group_order

Menghitung total kebutuhan dari produk yang benar-benar kompatibel.

Output:
- Total quantity.
- Daftar peserta.
- Jumlah per UMKM.

### compare_supplier_prices

Mengambil harga supplier dari database.

Output:
- Supplier.
- Harga per unit.
- Minimum quantity.
- Total harga.

AI tidak boleh mengarang harga atau supplier.

### create_order_draft

Membuat draft pembelian.

Draft berisi:
- Daftar peserta.
- Produk.
- Jumlah.
- Harga.
- Pembagian biaya.
- Supplier.
- Ringkasan rekomendasi.

Draft harus memiliki status menunggu persetujuan.

### submit_approved_order

Memfinalisasi pesanan setelah seluruh persetujuan yang diwajibkan telah lengkap.

Tool ini wajib melakukan validasi ulang di backend.

AI tidak boleh memanggil fungsi finalisasi jika persetujuan belum lengkap.

## 10.3 Agent Execution Flow

1. Pengguna memberikan instruksi.
2. Backend mengirim instruksi ke AI Agent.
3. Agent menentukan tools yang dibutuhkan.
4. Backend menjalankan tools.
5. Hasil tools dikembalikan kepada Agent.
6. Agent melanjutkan proses jika diperlukan.
7. Agent membuat ringkasan dan draft.
8. Draft ditampilkan di frontend.
9. Pengguna melakukan approval.
10. Backend memvalidasi dan memfinalisasi pesanan.

Gunakan batas jumlah tool call dan validasi input agar Agent tidak menjalankan proses tanpa batas.

Jangan memberi Agent akses database secara langsung tanpa kontrol backend.

## 10.4 AI Transparency

Frontend harus memperlihatkan status tindakan Agent, misalnya:

- Mengambil kebutuhan UMKM.
- Memeriksa spesifikasi produk.
- Menghitung jumlah pembelian.
- Membandingkan harga supplier.
- Membuat draft pesanan.

Tampilkan ringkasan keputusan, sumber data, dan hasil tindakan. Jangan menampilkan reasoning internal atau chain-of-thought tersembunyi.

---

# 11. HUMAN-IN-THE-LOOP APPROVAL

Human approval merupakan persyaratan penting.

Aturan:

1. Draft pesanan tidak otomatis menjadi pesanan final.
2. Setiap UMKM peserta wajib memberikan persetujuan.
3. Pesanan tidak dapat difinalisasi jika masih ada status pending.
4. Jika ada penolakan, pesanan tidak dapat difinalisasi.
5. Perubahan penting pada draft harus memicu proses persetujuan ulang.
6. Semua perubahan status harus disimpan di database.

Status yang digunakan:

- Draft
- Pending Approval
- Approved
- Rejected
- Needs Revision

Finalisasi harus dilakukan melalui backend, bukan hanya perubahan tampilan frontend.

Gunakan transaksi atau mekanisme database yang aman agar validasi dan finalisasi tidak dapat dilewati melalui request langsung.

---

# 12. BUSINESS RULES & CALCULATION

Gunakan data simulasi supplier.

Contoh:

| Jumlah | Harga per unit |
|---|---:|
| 100–199 | Rp1.000 |
| 200–399 | Rp900 |
| 400–599 | Rp800 |

Contoh kebutuhan:

| UMKM | Jumlah |
|---|---:|
| Kopi Senja | 100 |
| Kopi Pagi | 150 |
| Kopi Kita | 250 |
| Total | 500 |

Total harga:

500 × Rp800 = Rp400.000.

Pembagian:

- Kopi Senja: Rp80.000.
- Kopi Pagi: Rp120.000.
- Kopi Kita: Rp200.000.

Catatan:

- Angka di atas adalah data simulasi.
- Harga diambil dari database supplier.
- Perhitungan dilakukan oleh backend.
- AI hanya membantu mengatur proses dan menjelaskan hasil.
- Semua hasil perhitungan harus dapat diverifikasi.

Jika jumlah tidak mencapai minimum pembelian, tampilkan alternatif yang tersedia. Jangan memaksakan pesanan.

---

# 13. MVP SCOPE

Fokus pada fitur yang benar-benar diperlukan.

## 13.1 Must Have

- Landing page.
- Login dan register.
- Dashboard UMKM.
- Product catalog.
- Submit purchase needs.
- Database.
- Backend API.
- AI Agent dengan tool calling.
- Product matching.
- Group order calculation.
- Supplier price comparison.
- Draft order.
- Human approval.
- Order history.

## 13.2 Not Included in MVP

Jangan membangun fitur berikut:

- Payment gateway.
- Pembayaran otomatis.
- Sistem pengiriman.
- Tracking logistik.
- Negosiasi otomatis dengan supplier nyata.
- Integrasi marketplace.
- Aplikasi mobile.
- Sistem akuntansi.
- Analisis bisnis yang kompleks.
- Multi-agent system yang tidak diperlukan.

Jangan menambahkan fitur baru tanpa alasan yang jelas dan persetujuan pemilik proyek.

---

# 14. SECURITY & DATA VALIDATION

Pastikan:

- API key tidak pernah masuk ke frontend.
- File .env tidak diunggah ke GitHub.
- Password tidak disimpan secara manual.
- Gunakan autentikasi yang sesuai.
- Periksa hak akses setiap request.
- Terapkan Supabase RLS.
- Validasi jumlah dan harga.
- Cegah approval dari pengguna yang bukan peserta.
- Cegah finalisasi pesanan sebelum approval lengkap.
- Gunakan server-side validation.
- Hindari SQL injection dan penyalahgunaan API.
- Gunakan data dummy untuk demonstrasi.

Jangan menggunakan data pribadi UMKM sungguhan tanpa izin.

---

# 15. DEVELOPMENT WORKFLOW

PENTING: Jangan membangun seluruh aplikasi sekaligus.

Gunakan metode bertahap. Setiap tahap harus selesai dan diuji sebelum melanjutkan ke tahap berikutnya.

## Phase 0 — Project Inspection & Planning

1. Periksa direktori kerja.
2. Pastikan tidak menimpa proyek yang sudah ada.
3. Periksa skill dan plugin yang tersedia.
4. Baca PRD ini secara keseluruhan.
5. Buat rencana implementasi.
6. Buat dokumen arsitektur awal.

Output:
- implementation-plan.md
- architecture.md

Jangan langsung membuat seluruh kode aplikasi.

## Phase 1 — Environment Setup

1. Buat React + Vite + TypeScript menggunakan npm.
2. Install dan konfigurasi Tailwind CSS.
3. Install React Router.
4. Install Lucide React.
5. Konfigurasi ESLint.
6. Siapkan struktur frontend dan backend.
7. Buat halaman pengujian sederhana.
8. Jalankan aplikasi dan periksa error.

Output:
- Frontend berhasil berjalan.
- Tailwind berfungsi.
- Struktur proyek tersedia.
- Backend awal dapat dijalankan.

## Phase 2 — UI/UX Design & Frontend

Kerjakan berdasarkan urutan:

1. Design system.
2. Landing page.
3. Dashboard layout.
4. Sidebar dan navigation.
5. Dashboard.
6. Product catalog.
7. Submit needs.
8. AI Procurement.
9. Group Buying.
10. Approval.
11. Order History.
12. Login dan Register.

Gunakan dummy data terlebih dahulu.

Pastikan seluruh halaman memiliki tampilan konsisten dan responsive.

Setelah setiap halaman selesai, periksa tampilan di browser.

Output:
- Seluruh halaman utama selesai.
- Navigasi berfungsi.
- Tampilan responsive.
- Data dummy dapat ditampilkan.

## Phase 3 — Database Setup

1. Siapkan Supabase.
2. Buat tabel.
3. Buat foreign key.
4. Buat relasi.
5. Siapkan RLS.
6. Masukkan dummy data.
7. Uji query database.

Output:
- Database berjalan.
- Struktur tabel sesuai kebutuhan.
- Data dummy tersedia.

## Phase 4 — Backend Development

1. Buat Express server.
2. Buat konfigurasi Supabase.
3. Buat middleware autentikasi.
4. Buat validasi input.
5. Buat API katalog.
6. Buat API kebutuhan.
7. Buat API group order.
8. Buat API approval.
9. Buat API finalisasi.

Output:
- API berjalan.
- Endpoint telah diuji.
- Backend terhubung dengan database.

## Phase 5 — Frontend & Backend Integration

Hubungkan halaman frontend dengan API.

Pastikan:
- Data produk diambil dari database.
- Form kebutuhan benar-benar menyimpan data.
- Dashboard menampilkan data aktual.
- Group order mengambil data aktual.
- Status approval diperbarui dari backend.
- Riwayat pesanan mengambil data dari database.

Output:
- Aplikasi sudah memiliki alur bisnis yang berfungsi tanpa AI.

## Phase 6 — AI Agent Integration

1. Siapkan Gemini API.
2. Buat konfigurasi AI di backend.
3. Implementasikan tool calling.
4. Buat tools yang diperlukan.
5. Hubungkan Agent dengan backend.
6. Implementasikan product matching.
7. Implementasikan perhitungan group order.
8. Implementasikan supplier price comparison.
9. Implementasikan order draft.
10. Tampilkan aktivitas Agent di frontend.

Output:
- AI Agent dapat menggunakan tools.
- Agent dapat menyelesaikan alur pengadaan.
- Draft berhasil dibuat.

## Phase 7 — Human Approval

1. Buat tampilan detail approval.
2. Buat fungsi approve.
3. Buat fungsi reject.
4. Simpan status ke database.
5. Validasi seluruh persetujuan.
6. Implementasikan finalisasi pesanan.
7. Uji skenario penolakan dan perubahan draft.

Output:
- Human approval berjalan.
- Pesanan tidak dapat difinalisasi sebelum persetujuan lengkap.

## Phase 8 — Testing & Refinement

Uji seluruh alur:

- Registrasi.
- Login.
- Input kebutuhan.
- Penggabungan produk.
- Perhitungan harga.
- Pembuatan draft.
- Persetujuan.
- Penolakan.
- Finalisasi.
- Riwayat pesanan.

Periksa juga:

- Error console.
- Error API.
- Responsive layout.
- Loading state.
- Empty state.
- Error state.
- Validasi form.
- Security.
- Performa dasar.

## Phase 9 — Deployment

1. Siapkan environment production.
2. Deploy frontend.
3. Deploy backend.
4. Hubungkan database production.
5. Atur environment variables.
6. Uji website dari URL publik.
7. Pastikan website dapat diakses juri.
8. Siapkan akun demo.
9. Siapkan skenario demonstrasi.

Output:
- Website dapat diakses secara publik.
- Alur utama berjalan.
- Demo siap digunakan.

---

# 16. OPENCODE DEVELOPMENT INSTRUCTIONS

Bagian ini wajib diikuti selama proses pengembangan.

## 16.1 Use UI UX Pro Max Skill

Gunakan skill `ui-ux-pro-max` yang tersedia di lingkungan OpenCode.

Sebelum membuat desain:

1. Periksa apakah skill tersedia.
2. Baca instruksi skill.
3. Ikuti panduan desain yang diberikan.
4. Gunakan skill untuk menentukan layout, typography, warna, komponen, dan UX.
5. Terapkan design system secara konsisten.

Jangan hanya menyebutkan skill tanpa benar-benar menggunakan panduannya.

## 16.2 Use Ponytail Plugin / Skill

Gunakan Ponytail yang tersedia di lingkungan OpenCode.

Sebelum menggunakannya:

1. Periksa bagaimana Ponytail terpasang.
2. Periksa dokumentasi dan command yang tersedia.
3. Gunakan workflow Ponytail sesuai dokumentasi.
4. Gunakan fitur review jika tersedia untuk memeriksa hasil implementasi.
5. Jangan mengasumsikan nama command atau konfigurasi yang belum diverifikasi.

Gunakan Ponytail dan UI UX Pro Max secara saling melengkapi. Jika keduanya tidak dapat dipanggil dalam satu workflow, gunakan secara bergantian sesuai fungsi masing-masing.

## 16.3 Coding Principles

- Gunakan TypeScript.
- Hindari kode yang terlalu rumit.
- Buat komponen reusable jika memang diperlukan.
- Pisahkan UI, business logic, dan API services.
- Hindari duplikasi kode.
- Gunakan nama variabel yang jelas.
- Hindari membuat abstraksi yang belum dibutuhkan.
- Jangan menambahkan dependency tanpa alasan.
- Jangan menggunakan data dummy sebagai pengganti fitur yang seharusnya sudah terhubung.
- Jangan menghapus fitur yang sudah berjalan tanpa persetujuan.
- Jangan mengubah desain yang sudah disetujui tanpa alasan.

## 16.4 Beginner-Friendly Development

Pemilik proyek masih dalam tahap belajar React, TypeScript, Tailwind, backend, database, dan AI Agent.

Karena itu:

- Jelaskan setiap tahap pengerjaan.
- Berikan ringkasan file yang dibuat atau diubah.
- Jelaskan fungsi komponen penting.
- Jelaskan cara menjalankan aplikasi.
- Berikan instruksi testing.
- Jangan menyembunyikan error.
- Jangan mengklaim fitur selesai jika belum diuji.
- Hindari membuat kode yang terlalu abstrak sehingga sulit dipelajari.

## 16.5 Work Incrementally

Jangan mengimplementasikan seluruh PRD dalam satu kali proses.

Aturan:

1. Kerjakan satu phase terlebih dahulu.
2. Periksa hasil implementasi.
3. Jalankan aplikasi.
4. Perbaiki error.
5. Laporkan hasil.
6. Tunggu persetujuan untuk melanjutkan phase berikutnya.

Jika terdapat masalah teknis, jelaskan masalah dan alternatif sebelum mengambil keputusan besar.

Jangan mengubah technology stack tanpa persetujuan.

---

# 17. ACCEPTANCE CRITERIA

Proyek dianggap berhasil jika memenuhi kriteria berikut:

## Frontend

- Seluruh halaman utama tersedia.
- Navigasi berjalan.
- Responsive pada desktop dan mobile.
- UI konsisten.
- Tidak ada tombol utama yang tidak berfungsi.

## Backend & Database

- Data dapat disimpan.
- Data dapat diambil.
- API berjalan.
- Validasi berfungsi.
- Hak akses pengguna diterapkan.

## AI Agent

- AI dapat memahami instruksi.
- AI dapat memanggil tools.
- AI dapat mengambil data aktual.
- AI dapat menggabungkan kebutuhan yang sesuai.
- AI dapat menggunakan data harga supplier.
- AI dapat membuat draft pesanan.
- AI menampilkan ringkasan tindakan.

## Human Approval

- Setiap UMKM dapat memberikan persetujuan.
- Status approval tersimpan.
- Pesanan tidak dapat difinalisasi jika masih ada pending.
- Penolakan ditangani dengan benar.
- Finalisasi divalidasi backend.

## Deployment

- Website dapat diakses publik.
- Backend dapat diakses frontend.
- Database production terhubung.
- Akun demo tersedia.
- Skenario demonstrasi dapat dijalankan.

---

# 18. DEMO SCENARIO FOR COMPETITION

Gunakan tiga akun UMKM simulasi.

**Kopi Senja**
- Membutuhkan 100 gelas plastik 16 oz PET.

**Kopi Pagi**
- Membutuhkan 150 gelas plastik 16 oz PET.

**Kopi Kita**
- Membutuhkan 250 gelas plastik 16 oz PET.

Total kebutuhan: 500 gelas.

Harga simulasi:
- 100–199 pcs: Rp1.000/unit.
- 200–399 pcs: Rp900/unit.
- 400–599 pcs: Rp800/unit.

AI Agent melakukan:

1. Mengambil kebutuhan ketiga UMKM.
2. Memeriksa spesifikasi.
3. Menggabungkan kebutuhan.
4. Mengambil data harga supplier.
5. Menghitung total harga.
6. Membuat draft pesanan.
7. Menampilkan pembagian biaya.

Total simulasi: Rp400.000.

Pembagian:
- Kopi Senja: Rp80.000.
- Kopi Pagi: Rp120.000.
- Kopi Kita: Rp200.000.

Kemudian:

- Kopi Senja menyetujui.
- Kopi Pagi menyetujui.
- Kopi Kita masih menunggu.

AI Agent tidak boleh memfinalisasi pesanan.

Setelah Kopi Kita menyetujui, backend melakukan validasi ulang dan pesanan dapat difinalisasi.

Skenario ini harus dapat didemonstrasikan secara langsung.

---

# 19. FINAL INSTRUCTION

Prioritas utama proyek adalah menghasilkan aplikasi yang benar-benar bekerja, bukan hanya memiliki tampilan menarik.

Urutan prioritas:

1. Functional correctness.
2. AI Agent capabilities.
3. Human-in-the-loop approval.
4. Database and backend reliability.
5. UI/UX quality.
6. Deployment readiness.

Jangan membuat aplikasi terlalu kompleks.

Jangan menambahkan fitur yang tidak dibutuhkan.

Jangan mengarang data supplier atau harga.

Jangan membuat AI Agent hanya sebagai chatbot.

Jangan mengabaikan validasi backend.

Jangan langsung mengerjakan seluruh proyek sekaligus.

**MULAI DARI PHASE 0: PROJECT INSPECTION & PLANNING.**

Periksa lingkungan kerja, periksa ketersediaan UI UX Pro Max dan Ponytail, baca PRD ini, kemudian buat implementation plan.

Setelah Phase 0 selesai, laporkan hasil dan tunggu persetujuan sebelum melanjutkan ke Phase 1.

Target akhirnya adalah MVP BelanjaBareng AI yang sederhana, profesional, fungsional, dan mampu menunjukkan kolaborasi nyata antara manusia dan AI Agent.
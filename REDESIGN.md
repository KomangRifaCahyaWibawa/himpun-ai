# REDESIGN.md
# HIMPUN — DESIGN SYSTEM & REDESIGN ROADMAP

## 1. PROJECT IDENTITY

### Product Name
Himpun

### Tagline
Satukan kebutuhan usaha, jangkau harga grosir.

### Product Description
Himpun adalah platform pengadaan kolektif berbasis AI Agent untuk UMKM makanan dan minuman.

Himpun membantu beberapa UMKM menggabungkan kebutuhan pengadaan, mencocokkan spesifikasi produk, membandingkan harga supplier, menghitung pembagian biaya, dan menyusun pesanan kolektif.

AI Agent bertugas mengoordinasikan proses tersebut melalui tool calling dan pemrosesan data. Keputusan akhir tetap berada di tangan pemilik UMKM melalui mekanisme Human-in-the-Loop Approval.

### Target Users
- UMKM makanan.
- UMKM minuman.
- Kedai kopi.
- Warung makan.
- Usaha katering.
- Restoran kecil.
- Usaha makanan ringan.

### Brand Positioning
Himpun bukan marketplace biasa dan bukan sekadar chatbot AI.

Himpun merupakan platform koordinasi pengadaan bersama yang membantu UMKM mendapatkan proses pengadaan lebih terstruktur dan harga pembelian yang lebih kompetitif melalui penggabungan kebutuhan.

AI Agent adalah teknologi pendukung utama, bukan nama brand.

---

# 2. GLOBAL DESIGN DIRECTION

## Design Concept

**Modern Editorial + Pixel Procurement**

Identitas visual Himpun harus memiliki karakter:
- Modern.
- Minimalist.
- Editorial.
- Refined.
- Professional.
- Clean.
- Subtle technological accent.

Gunakan kombinasi tipografi editorial, whitespace yang luas, visualisasi data pengadaan, dan aksen pixel yang terinspirasi dari identitas Himpun.

Pixel merupakan elemen visual pendukung, bukan tema retro game.

### Avoid
- Generic SaaS templates.
- Retro 8-bit game appearance.
- Excessive gradients.
- Neon colors.
- Excessive glow.
- Glassmorphism berlebihan.
- Generic fade-in-up animations.
- Excessive cards with identical layouts.
- Excessive decorative elements.
- Heavy animation libraries without approval.

---

# 3. GLOBAL COLOR SYSTEM

## Base Colors
- White: #FFFFFF
- Off White: #F8FAF8
- Soft Gray: #F0FDF4

## Pixel Cloud Palette
- #FFFFFF
- #F0FDF4
- #DCFCE7
- #BBF7D0
- #86EFAC
- #34D399
- #059669

## Brand Colors
- Forest Green: #166534
- Deep Green: #14532D
- Dark Forest: #0F291E

## Typography Colors
- Charcoal: #1F2937
- Secondary Gray: #6B7280
- Muted Gray: #9CA3AF

## Border
- #E5E7EB

Gunakan Forest Green sebagai identitas utama. Hindari penggunaan hijau secara berlebihan pada seluruh permukaan website.

---

# 4. GLOBAL TYPOGRAPHY

### Editorial Headline
Instrument Serif.

Penggunaan:
- Hero headline.
- Section heading tertentu.
- Statement typography.
- Editorial visual emphasis.

Gunakan regular dan italic dengan ukuran yang proporsional.

### UI and Body
Plus Jakarta Sans.

Penggunaan:
- Navigation.
- Buttons.
- Body text.
- Dashboard.
- Data visualization.
- Forms.
- Product information.

### Numeric Typography
Gunakan Plus Jakarta Sans dengan:
- tabular-nums.
- whitespace-nowrap untuk nominal penting.
- Konsistensi format Rupiah.

---

# 5. MOTION DESIGN PHILOSOPHY

Animasi merupakan bagian dari identitas Himpun, bukan sekadar dekorasi.

Tujuan animasi:
1. Membantu pengguna memahami informasi.
2. Memberikan karakter visual yang khas.
3. Memperkuat hubungan antara scroll dan perubahan konten.
4. Membuat interaksi terasa presisi.
5. Menjaga pengalaman tetap ringan dan nyaman.

## Anti-Generic Motion Rules

DILARANG menggunakan:
- Fade-in-up seragam untuk semua section.
- Animasi opacity 0 ke 1 sebagai satu-satunya efek masuk.
- TranslateY(20px) berulang pada seluruh elemen.
- Bounce berlebihan.
- Parallax ekstrem.
- Blur saat scrolling.
- Animasi yang membuat teks sulit dibaca.
- Gerakan horizontal atau vertikal yang membuat pengguna pusing.

Setiap section harus memiliki karakter animasi yang sesuai dengan kontennya.

Jangan menggunakan semua animasi sekaligus hanya demi membuat website terlihat ramai.

Prioritaskan beberapa animasi utama yang memiliki tujuan jelas.

---

# 6. MOTION TECHNOLOGY & PERFORMANCE

Gunakan teknologi yang sudah tersedia di proyek.

Prioritas implementasi:
- React Hooks.
- TypeScript.
- CSS transitions.
- CSS keyframes.
- IntersectionObserver.
- requestAnimationFrame.
- CSS custom properties.
- HTML5 Canvas untuk pixel animation jika diperlukan.

Jangan memasang GSAP, Framer Motion, Lenis, atau library animasi eksternal lainnya tanpa persetujuan.

## Performance Rules

1. Jangan memicu React re-render seluruh halaman setiap kali scroll.
2. Gunakan useRef dan pembaruan CSS custom properties secara langsung.
3. Gunakan transform dan clip-path untuk animasi visual.
4. Hindari animasi width, height, margin, top, dan left.
5. Batasi penggunaan DOM untuk elemen pixel.
6. Gunakan requestAnimationFrame secara efisien.
7. Hentikan animasi ketika elemen tidak terlihat.
8. Hentikan animasi ketika tab browser tidak aktif.
9. Bersihkan event listener dan animation frame ketika komponen dilepas.
10. Gunakan IntersectionObserver untuk animasi yang hanya perlu dijalankan sekali.

## Reduced Motion

Wajib mendukung prefers-reduced-motion: reduce.

Jika aktif:
- Tampilkan seluruh teks secara langsung.
- Jangan menyembunyikan konten.
- Nonaktifkan animasi berulang.
- Tampilkan angka akhir tanpa odometer.
- Nonaktifkan scroll scrubbing yang tidak diperlukan.
- Gunakan layout statis yang tetap menarik.

Konten tidak boleh bergantung pada animasi agar dapat dibaca.

---

# 7. GLOBAL MOTION COMPONENTS

Komponen berikut merupakan referensi motion system yang dapat digunakan kembali apabila sesuai kebutuhan halaman.

Jangan membuat seluruh komponen sekaligus jika belum diperlukan.

## 7.1 Letter Wave

Tujuan:
Memberikan gerakan tipografi editorial pada headline dan teks pendek.

Karakter:
- Huruf bergerak secara berurutan.
- Menggunakan gerakan vertikal kecil yang membentuk gelombang.
- Setiap huruf memiliki delay yang terkontrol.
- Gerakan harus halus dan tidak berlebihan.
- Tidak digunakan untuk paragraf panjang.

Hindari memecah seluruh paragraf menjadi ratusan elemen jika tidak diperlukan.

Gunakan hanya pada headline atau teks yang memang membutuhkan penekanan.

## 7.2 Pixel-Sweep Heading Reveal

Komponen referensi:
PixelSweepHeading.tsx

Tujuan:
Menampilkan heading melalui sapuan masker dari kiri ke kanan.

Implementasi:
- Bungkus teks menggunakan overflow-hidden.
- Gunakan clip-path untuk membuka teks.
- Trigger sekali menggunakan IntersectionObserver.
- Gunakan easing cubic-bezier(0.22, 1, 0.36, 1).
- Tambahkan satu kotak pixel kecil yang mengikuti ujung sapuan.
- Pixel mengecil dan menghilang ketika teks terbuka penuh.

Jangan menggunakan fade sebagai efek utama.

Jika JavaScript belum siap atau reduced motion aktif, heading harus tetap terlihat secara utuh.

## 7.3 Reading Illumination Scrub

Komponen referensi:
ScrollScrubText.tsx

Tujuan:
Memberikan pengalaman membaca yang mengikuti posisi scroll.

Implementasi:
- Pecah kalimat menjadi kata.
- Pertahankan wrapping teks secara alami.
- Kata berubah dari abu-abu redup menjadi Charcoal berdasarkan progres scroll.
- Kata kunci tertentu berubah menjadi Forest Green.
- Kata kunci dapat memiliki underline yang muncul melalui scaleX.

Kata kunci contoh:
- Harga grosir.
- Spesifikasi.
- Pengadaan kolektif.
- Persetujuan.

Jangan mengubah seluruh paragraf menjadi animasi fade.

Teks harus tetap terbaca meskipun scroll bergerak cepat.

## 7.4 Price Odometer

Komponen referensi:
PriceOdometer.tsx

Tujuan:
Memvisualisasikan perubahan harga melalui angka yang bergerak vertikal seperti odometer mekanis.

Data simulasi:
- Rp1.000 menjadi Rp800 per pcs.
- 100 + 150 + 250 menjadi 500 pcs.
- Rp475.000 menjadi Rp400.000.
- Penghematan simulasi Rp75.000.

Implementasi:
- Gunakan kolom digit vertikal.
- Gunakan font tabular-nums.
- Setiap digit bergerak menggunakan translateY.
- Gunakan offset kecil agar digit berhenti secara berurutan.
- Harga lama memiliki garis coret horizontal scaleX.

Jangan menggunakan count-up acak dari nol.

Pastikan hasil angka selalu akurat dan tidak berubah menjadi nilai yang salah ketika pengguna scroll naik atau turun.

## 7.5 Sticky Procurement Deck

Komponen referensi:
ProcurementStory.tsx

Tujuan:
Menampilkan perjalanan pengadaan secara interaktif melalui storytelling yang mengikuti scroll.

Desktop:
- Layout dua kolom.
- Kolom kiri berisi empat langkah naratif.
- Kolom kanan menggunakan satu workspace sticky.
- Workspace berganti sesuai langkah aktif.

Empat langkah:

01 — Kumpulkan Kebutuhan
- Kopi Senja: 100 pcs.
- Kopi Pagi: 150 pcs.
- Kopi Kita: 250 pcs.

02 — Cocokkan Spesifikasi
- Ukuran: 16 oz.
- Material: PET.

03 — Bandingkan Supplier
- CV Kemasan Nusantara: Rp800.
- PT Sumber Kemasan: Rp820.
- Toko Kemasan Jaya: Rp850.

04 — Gerbang Persetujuan Manusia
- Draft: GO-2026-003.
- Status contoh: 2/3 disetujui.
- Pesanan belum dapat difinalisasi selama persetujuan yang diwajibkan belum lengkap.

Animasi perpindahan:
Gunakan vertical shutter wipe dengan clip-path.

Panel baru terbuka dari bawah ke atas.

Jangan menggunakan crossfade biasa sebagai transisi utama.

Tampilkan nama tool yang sesuai dengan langkah aktif.

Mobile:
- Nonaktifkan sticky.
- Tampilkan langkah sebagai daftar vertikal.
- Pertahankan keterbacaan.
- Gunakan indikator progres yang ringan.

## 7.6 Pixel Curtain Divider

Komponen referensi:
PixelDivider.tsx

Tujuan:
Menjadi transisi visual antara section terang dan section gelap.

Implementasi:
- Strip tiga sampai empat baris pixel.
- Gunakan palet hijau Himpun.
- Maksimal sekitar 60–80 elemen pixel.
- Pixel muncul bertahap dengan variasi delay yang terkontrol.
- Gunakan transform scale.
- Hubungkan progres animasi dengan scroll.

Jangan menggunakan ratusan elemen DOM.

## 7.7 Scroll-Velocity Spec Strip

Komponen referensi:
SpecScrollStrip.tsx

Tujuan:
Menampilkan pita spesifikasi kemasan yang bergerak mengikuti scroll pengguna.

Contoh teks:
- Gelas PET 16 oz.
- Flat Lid 92mm.
- Dome Lid 98mm.
- Kraft Paper Bag M.
- Cup Sleeve.
- Tray 2 Cup.
- Cup Holder.
- Straw Kertas.

Implementasi:
- Gunakan transform translate3d.
- Gerakan mengikuti posisi scroll.
- Scroll turun menggeser pita ke kiri.
- Scroll naik menggeser pita ke kanan.
- Hindari marquee yang bergerak terus tanpa kontrol.

---

# 8. REUSABLE MOTION UTILITIES

Jika diperlukan, buat utilitas khusus dalam folder motion.

Contoh:

client/src/pages/LandingPage/motion/

- useScrollProgress.ts
- useReducedMotion.ts
- PixelSweepHeading.tsx
- ScrollScrubText.tsx
- PriceOdometer.tsx
- PixelDivider.tsx
- SpecScrollStrip.tsx

Catatan:
Nama dan lokasi file merupakan referensi. Sesuaikan dengan struktur proyek yang sebenarnya.

## useScrollProgress.ts

Hook bertugas menghitung progres scroll elemen dari 0 sampai 1.

Persyaratan:
- Passive scroll listener.
- requestAnimationFrame untuk membatasi pembaruan.
- Pembaruan CSS custom property melalui ref.
- Hindari React state update pada setiap frame.
- Bersihkan listener dan animation frame.

Gunakan CSS variable seperti --p atau --progress secara konsisten.

Jangan membuat hook terlalu kompleks.

## useReducedMotion.ts

Hook mendeteksi prefers-reduced-motion.

Pastikan perubahan preferensi pengguna saat aplikasi berjalan juga dapat ditangani.

---

# 9. DATA & VISUAL CONSISTENCY

Gunakan data simulasi yang konsisten.

Contoh:
- Kopi Senja.
- Kopi Pagi.
- Kopi Kita.
- CV Kemasan Nusantara.
- PT Sumber Kemasan.
- Toko Kemasan Jaya.
- GO-2026-003.

Perhitungan simulasi:
- 100 + 150 + 250 = 500 pcs.
- 500 × Rp800 = Rp400.000.
- 500 × Rp950 = Rp475.000.
- Penghematan = Rp75.000.

Seluruh data supplier dan harga harus ditandai sebagai simulasi jika belum berasal dari supplier sungguhan.

Jangan membuat klaim transaksi nyata.

Jangan mengubah data backend hanya untuk kebutuhan animasi.

---

# 10. REDESIGN ROADMAP

Redesign dilakukan bertahap.

Jangan mengerjakan seluruh halaman sekaligus.

## Phase R1 — Landing Page Redesign

Status: Prioritas pertama.

Ruang lingkup:
- Branding Himpun.
- Floating Pill Navbar.
- Hero Section.
- Pixel Cloud Canvas.
- Letter Wave.
- Pixel-Sweep Heading.
- Reading Illumination.
- Price Odometer.
- Sticky Procurement Deck.
- Pixel Curtain Divider.
- Spec Scroll Strip.
- Problem Section.
- How It Works.
- AI Agent Section.
- Advantages.
- Final CTA.
- Footer.

Target:
Landing Page memiliki identitas visual kuat, animasi khas, responsif, dan tetap ringan.

Setelah selesai, hentikan pekerjaan dan tunggu persetujuan.

## Phase R2 — Dashboard Redesign

Status: Menunggu persetujuan R1.

Ruang lingkup:
- Dashboard pengguna.
- Sidebar.
- Navigation.
- Summary metrics.
- Data visualization.
- Activity history.
- Procurement overview.
- Konsistensi warna dan typography.

Jangan mengubah business logic atau backend tanpa persetujuan.

## Phase R3 — Authentication Redesign

Status: Menunggu persetujuan R2.

Ruang lingkup:
- Login.
- Register.
- Form pendaftaran UMKM.
- Authentication layout.
- Responsive design.

Pastikan fungsi autentikasi yang sudah ada tetap bekerja.

## Phase R4 — Global Consistency Review

Status: Menunggu persetujuan R3.

Ruang lingkup:
- Konsistensi branding.
- Konsistensi typography.
- Konsistensi warna.
- Konsistensi spacing.
- Responsive review.
- Accessibility.
- Performance.
- Build verification.

---

# 11. STRICT DEVELOPMENT RULES

1. Selalu periksa struktur proyek sebelum mengubah kode.
2. Baca PRD.md untuk memahami fungsi aplikasi.
3. Baca REDESIGN.md untuk memahami arah visual.
4. Periksa versi dependency yang sudah terpasang.
5. Jangan memasang library baru tanpa persetujuan.
6. Jangan mengubah backend ketika mengerjakan redesign UI.
7. Jangan menghapus fitur yang sudah ada.
8. Jangan melakukan refactor global tanpa alasan.
9. Gunakan komponen yang dapat digunakan kembali jika memang diperlukan.
10. Jangan membuat abstraksi berlebihan.
11. Pertahankan TypeScript.
12. Gunakan Lucide React untuk ikon.
13. Seluruh UI menggunakan Bahasa Indonesia yang natural.
14. Jangan membuat tombol yang tidak memiliki fungsi.
15. Jangan mengklaim testing berhasil jika belum dijalankan.

Gunakan skill UI UX Pro Max yang sudah tersedia jika relevan.

Periksa dokumentasi dan workflow Ponytail jika tersedia. Gunakan sebagai proses review tambahan, bukan alasan untuk menambah dependency baru.

---

# 12. QUALITY GATES

Setiap tahap redesign harus memiliki pemeriksaan sendiri.

Minimal:
- Build berhasil.
- Tidak ada TypeScript error.
- Tidak ada console error penting.
- Responsive design diperiksa.
- Tidak ada horizontal overflow.
- Interaksi tombol berfungsi.
- Animasi tidak menghalangi konten.
- Reduced motion berfungsi.
- Tidak ada perubahan di luar scope.

Ukuran pengujian utama:
- Desktop 1440px.
- Desktop 1280px.
- Mobile 390px.

---

# 13. FINAL WORKFLOW INSTRUCTION

REDESIGN.md adalah pedoman desain global.

Dokumen ini tidak memberikan izin kepada AI Agent untuk langsung mengerjakan semua tahap.

Setiap tahap harus menggunakan prompt implementasi tersendiri.

Setelah menyelesaikan satu tahap:
1. Laporkan seluruh perubahan.
2. Laporkan file yang dibuat dan diubah.
3. Jelaskan animasi dan implementasinya.
4. Laporkan hasil testing.
5. Sebutkan masalah yang belum selesai.
6. Berhenti dan tunggu persetujuan eksplisit.

**Jangan melanjutkan ke tahap berikutnya tanpa persetujuan pengguna.**
<div align="center">

# Ainul Bimbel SKD Kedinasan & CPNS

### Platform Belajar & Tryout Online

**Modul materi PDF terproteksi ala Scribd, tryout berwaktu dengan penilaian otomatis, dan bimbingan langsung dengan alumni**
dengan sistem akses gratis dan premium yang diverifikasi admin

<br/>

![Next.js](https://img.shields.io/badge/Next.js_16.4-App_Router-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React_19-UI-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-Styling-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma_7_&_Supabase-336791?style=for-the-badge&logo=postgresql&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-%E2%89%A5_20-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)

[✨ Fitur](#-fitur-utama) •
[🏗️ Arsitektur](#️-arsitektur-sistem) •
[💳 Billing](#-alur-pembayaran) •
[🛡️ Keamanan](#️-keamanan) •
[🚀 Instalasi](#-panduan-instalasi-cepat) •
[🗺️ Roadmap](#️-roadmap--progres) •
[❓ FAQ](#-faq--pemecahan-masalah)

</div>

---

## 📖 Tentang Proyek

Aplikasi ini adalah **platform belajar daring** yang menggabungkan modul materi PDF terproteksi, tryout berwaktu (CAT), dan layanan konsultasi dalam satu tempat. Peserta dapat mencoba sebagian konten secara gratis, lalu membuka seluruh akses lewat paket premium. Dirancang dengan tiga prinsip utama:

| Prinsip | Penjelasan |
|---|---|
| 🔒 **Terstruktur & Aman** | Hak akses dicek di sisi server, bukan frontend. Bab PDF yang terkunci dipotong di server (tidak pernah dikirim ke browser peserta gratis) sehingga tidak bisa dibobol lewat Inspect Element. |
| 💬 **Terhubung dengan Admin** | Bukti bayar terikat ke order dan otomatis muncul di chat admin, sehingga riwayat tidak tenggelam dalam percakapan. |
| 🧩 **Mudah Dikembangkan** | Tabel order dirancang agar payment gateway bisa dipasang kapan saja tanpa mengubah struktur data. |

> 💡 **Mengapa transfer manual dulu?**
> Gratis, tanpa registrasi bisnis, dan cepat dijalankan. Admin cukup memverifikasi bukti bayar, lalu langganan aktif otomatis.

---

## ✨ Fitur Utama

### 👤 Sisi Peserta

| Fitur | Deskripsi |
|---|---|
| 🔐 **Autentikasi & Keamanan** | Login dengan **Google OAuth** atau **Email & Password**, register, lupa/reset password, onboarding biodata wajib (+62 WhatsApp), ganti password, dan keluar dari semua perangkat (`tokenVersion`). |
| 🏠 **Dashboard Terpadu** | Hero Banner dinamis (auto-slide 5 detik), ringkasan progres melingkar (*Circular Stats*), statistik skor, kartu modul materi, dan kartu simulasi tryout. |
| 📚 **Modul Materi Ala Scribd** | Pembaca PDF berbasis `<canvas>` anti-download & anti-save (`Ctrl+S`/`Ctrl+P`/klik kanan diblokir), seluruh bab tersambung otomatis ke bawah (*Continuous Scroll*), kontrol halaman & zoom vertikal ala Scribd, serta **Blur Paywall Anti-Inspect Element** saat mencapai bab premium. |
| 🔎 **Search & Filter Minimalis** | Pencarian terpusat di Topbar dengan popover filter modern (*Segmented Switch*: `Module` / `Tryout` + filter kategori `Semua`, `TWK`, `TIU`, `TKP`, `SKD`). |
| ⏱️ **Tryout Berwaktu** | Timer, auto-submit, penilaian otomatis (termasuk skor berbobot), hasil, dan pembahasan. |
| 💎 **Premium** | Pilih paket, unggah bukti bayar, dan pantau status order. |
| 💬 **Chat Admin** | Komunikasi langsung untuk klarifikasi pembayaran dan bimbingan. |
| ⚙️ **Pengaturan** | Profil, keamanan akun, dan riwayat pengerjaan. |

### 🛠️ Sisi Admin

| Fitur | Deskripsi |
|---|---|
| 🖼️ **Kelola Hero Banner** | Tambah/hapus slide pengumuman di dashboard dengan gambar di sisi kanan yang menyatu mulus (*CSS Alpha Mask*). |
| 📖 **Kelola Modul & Bab PDF** | Tambah modul dengan upload **1 file PDF per bab**, import **Gambar Cover Card Biru** (menyatu mulus ala Hero Banner), atur batas bab gratis (`freeChapterLimit`), serta 4 tombol aksi cepat di tiap kartu modul (**Buka Modul**, **Edit & Bab**, **Jadikan Draft / Publish**, **Hapus**). |
| 📝 **Kelola Tryout & Soal** | Editor per soal dan **import Excel/CSV** dengan preview dan validasi. |
| 🏷️ **Paket Harga** | Atur nama, harga, dan masa aktif paket. |
| ✅ **Verifikasi Order** | Approve/reject bukti bayar, langganan dibuat otomatis. |
| 📥 **Inbox Chat** | Balas pesan peserta dalam satu tempat. |
| 👥 **Kelola User** | Ban pengguna, ubah role, dan telusuri audit log. |

---

## 🧰 Tech Stack

| Lapisan | Teknologi | Status |
|---|---|:---:|
| Framework | Next.js 16.4.6 (App Router + Turbopack) + TypeScript | ✅ |
| Styling | Tailwind CSS v4 (WCAG 2.1 AA/AAA Accessible) | ✅ |
| Autentikasi | Auth.js v5 (`next-auth@beta`) — Email/Password (`scrypt`) + Google OAuth | ✅ |
| Database | PostgreSQL (Supabase) + Prisma 7 ORM (`@prisma/adapter-pg`) | ✅ |
| Rate Limit & Lockout | PostgreSQL (`rate_limit_buckets`) + In-Memory Fast Reject + Account Lockout (5x gagal = kunci 15 menit) | ✅ |
| Storage | Supabase Storage (`tryout-files` bucket) + Auto Local Fallback (`public/uploads`) | ✅ |
| PDF Reader | Protected Canvas Reader (`PDF.js` Canvas + Server-Side Paywall Strip) | ✅ |
| Animasi Sistem | Custom Lottie Web Player (`404 Not Found` & `Error Boundary`) | ✅ |
| Realtime Chat | Supabase Realtime / Polling | 🕓 |
| Import Soal | SheetJS (`xlsx` / CSV Parser) | 🕓 |

> ✅ sudah diimplementasikan  •  🕓 tahap berikutnya

---

## 🏗️ Arsitektur Sistem

Satu project Next.js melayani halaman peserta, dashboard admin, dan API sekaligus dengan Role-Based Authorization (`ADMIN` vs `PARTICIPANT`) di dalam satu layout `/dashboard`.

```
┌────────────────────────────────────────────────────────┐
│               Peserta / Admin (Browser)                │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│                Next.js 16.4 (App Router)               │
│  ├─ Halaman & Komponen UI (/dashboard, /modules, dll.) │
│  ├─ Pembaca PDF Terproteksi (Canvas Ala Scribd)        │
│  └─ Route Handler (/api/upload) & Server Actions       │
│       ├─ Auth Guard & Role Check (ADMIN / PARTICIPANT) │
│       ├─ Rate Limit & Account Lockout                  │
│       └─ Server-Side Content Stripping (Bab Terkunci)  │
└──────────┬──────────────────────────┬──────────────────┘
           │                          │
┌──────────▼──────────┐    ┌──────────▼──────────┐
│ PostgreSQL Supabase │    │  Supabase Storage   │
│     (Prisma 7)      │    │ (PDF Bab, Gambar    │
│  + RateLimitBucket  │    │  Cover, Bukti Bayar)│
└─────────────────────┘    └─────────────────────┘
```

### 🗄️ Desain Database (SudahTermigrasi di Supabase)

| Tabel | Fungsi | Kolom utama |
|---|---|---|
| `users` | Akun & Profil | email, password_hash, role (`ADMIN`/`PARTICIPANT`), gender, whatsapp, domicile, institution, token_version, failed_login_attempts, locked_until |
| `dashboard_banners` | Slide Hero Dashboard | heading, description, button_text, button_link, image_url, sort_order, is_active |
| `modules`, `module_chapters` | Modul & Bab PDF | slug, category, cover_url, free_chapter_limit, is_published, pdf_url, video_url, sort_order |
| `tryouts` | Paket Soal CAT | duration_minutes, free_attempt_limit, free_question_limit |
| `questions`, `question_options` | Soal dan Opsi | type, is_correct, score |
| `tryout_attempts`, `attempt_answers` | Pengerjaan Tryout | score, status, answer |
| `plans`, `plan_items` | Paket Premium | price, duration_days |
| `orders` | Invoice Manual | invoice_no, unique_code, method, status, proof_url |
| `subscriptions` | Hak Akses Premium | starts_at, ends_at, status |
| `conversations`, `messages` | Chat Bantuan | order_id, attachment_url, read_at |
| `audit_logs` | Jejak Aksi & Progres | actor_id, action (`MODULE_STUDIED`, `MODULE_CREATED`, dll.), target_type, target_id, meta |
| `rate_limit_buckets` | Rate Limiter Gratis | key, count, expires_at |

### 🔑 Aturan Akses Konten & Proteksi Anti-Inspect Element

```text
canAccessChapter(user, chapter):
  bab.sortOrder ≤ module.freeChapterLimit → Server mengirim pdfUrl asli (dirender ke <canvas> anti-download)
  user.isPremium (Subscription aktif / Admin) → Server mengirim pdfUrl asli
  selain itu → Server mengirim pdfUrl: null & body: "" (Frontend menggambar Kanvas Siluet Blur + Kartu Upgrade Pro)
```

---

## 💳 Alur Pembayaran

```text
Pilih paket ──► Order PENDING ──► Upload bukti ──► WAITING_VERIFICATION
                                                          │
                                   ┌──────────────────────┴───────┐
                                   ▼                              ▼
                            Admin APPROVE                  Admin REJECT
                                   │                              │
                          Order PAID + Subscription        Order REJECTED
                              aktif otomatis             (alasan dikirim ke chat)
```

| Status Order | Arti |
|---|---|
| `PENDING` | Invoice dibuat, menunggu bukti bayar |
| `WAITING_VERIFICATION` | Bukti terunggah, menunggu admin |
| `PAID` | Disetujui, langganan aktif |
| `REJECTED` | Ditolak, ada alasan penolakan |
| `EXPIRED` | Melewati batas waktu bayar |

---

## 🎨 Panduan Desain UI

| Peran | Warna |
|---|---|
| Biru utama (Deep Petrol Ocean Blue) | `#0c4f82` → `#072c4d` → `#04182b` |
| Aksen / Badge Kategori / CTA | `#f04e18` (Oranye) |
| Font Utama | `Geist Sans` (Konsisten di seluruh halaman) |

Ciri layout:
- Sidebar melengkung (`rounded-tr-[44px]`) dengan mode *collapse* (icon-only) dan tombol keluar di bagian bawah.
- Topbar bersih dengan Search Bar minimalis + ikon *Sliders Filter* (`Module` / `Tryout` & kategori `TWK`, `TIU`, `TKP`, `SKD`), serta popover status akun (`Welcome, {nama}`).
- Card **Upgrade to Pro** di kolom kanan dashboard dengan tiga benefit (*Full akses soal try out*, *Module update full akses*, *Bimbingan langsung dengan alumni kedinasan*).
- Gambar pada **Hero Banner**, **Card Biru Modul**, dan **Header Modul** menyatu halus di sisi kanan menggunakan CSS `mask-image`.

---

## 🛡️ Keamanan

| Lapisan | Perlindungan |
|---|---|
| 🚦 **Rate Limit & Lockout** | Percobaan login gagal ≥ 5 kali mengunci akun selama 15 menit; rate limiter berbasis PostgreSQL (`rate_limit_buckets`). |
| 🔒 **Anti-Download & Anti-Inspect PDF** | PDF dirender ke `<canvas>` tanpa toolbar browser, klik kanan & `Ctrl+S`/`Ctrl+P` diblokir, dan URL PDF bab terkunci tidak pernah dikirim dari server. |
| 🧑‍⚖️ **Role & Session Revocation** | Setiap Server Action & API mengecek role; fitur *Keluar dari Semua Perangkat* menaikkan `tokenVersion` di database. |
| 📎 **Upload Tervalidasi** | Endpoint `/api/upload` memvalidasi sesi login, role Admin untuk materi/banner, dan batas ukuran file (hingga 25 MB). |
| 🧾 **Audit Log** | Pembuatan/perubahan modul, penambahan bab, dan progres belajar peserta tercatat otomatis di tabel `audit_logs`. |

---

## 🚀 Panduan Instalasi Cepat

### Prasyarat
- Node.js ≥ 20
- npm
- PostgreSQL (Supabase)

### Langkah

```bash
# 1. Clone repository
git clone <url-repository>
cd tryout-app

# 2. Pasang dependensi
npm install

# 3. Salin dan isi environment (.env dan .env.local)
cp .env.example .env

# 4. Jalankan migrasi database & generate Prisma Client
npx prisma migrate dev

# 5. Jalankan mode pengembangan
npm run dev
```

Buka `http://localhost:3000`.

### Konfigurasi Environment (`.env` & `.env.local`)

```env
# Database Supabase (.env)
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."

# Auth.js & Google OAuth (.env.local)
AUTH_SECRET="..."
AUTH_GOOGLE_ID="..."
AUTH_GOOGLE_SECRET="..."

# Daftar Email yang Otomatis Menjadi ADMIN (.env.local)
ADMIN_EMAILS="ainultryoutapp@gmail.com"

# Supabase Storage (.env.local)
NEXT_PUBLIC_SUPABASE_URL="https://ogmnxetftuzfbzfhbbhf.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="..."
```

> ⚠️ Jangan pernah meng-commit file `.env` atau `.env.local`.

---

## 🗺️ Roadmap & Progres

> 📅 Terakhir diperbarui: **29 November 2026**
> 📍 Posisi saat ini: **Autentikasi, Onboarding, Dashboard Terpadu, Storage, dan Modul Materi PDF Ala Scribd selesai 100%. Berikutnya: Simulasi Tryout CAT (`/dashboard/tryouts`).**

### ✅ Selesai Dikerjakan
- [x] **Inisialisasi & Database**: Next.js 16.4.6 + TypeScript + Tailwind CSS v4 + Prisma 7 ORM dengan seluruh skema tabel di Supabase PostgreSQL.
- [x] **Autentikasi Lengkap & Keamanan**:
  - Login dengan **Google OAuth** dan **Email + Password (`scrypt`)**.
  - Halaman terpisah untuk `/login`, `/register`, `/forgot-password`, dan `/reset-password` dengan latar bola 3D biru tua dan validasi error *inline* tepat di bawah tiap kolom input.
  - Rate limiting PostgreSQL + *Account Lockout* 15 menit setelah 5x gagal login + pencabutan sesi di semua perangkat (`tokenVersion`).
- [x] **Onboarding Peserta Baru (`/onboarding`)**:
  - Form wajib untuk peserta baru: Nama Lengkap, Jenis Kelamin, Nomor WhatsApp aktif (prefix permanen `+62` & otomatis menghapus angka `0` di depan), Instansi, dan Alamat Domisili.
- [x] **Halaman Sistem & Pengaturan (`/dashboard/profile`)**:
  - Halaman `404 Not Found` (dengan tombol kembali pintar) dan `Error` menggunakan animasi Lottie tanpa konflik *peer-dependency*.
  - Halaman pengaturan profil, ganti password, dan tombol keluar dari semua perangkat.
- [x] **Dashboard Terpadu (`/dashboard`)**:
  - Layout responsif dengan sidebar melengkung (`rounded-tr-[44px]`) yang bisa di-collapse (icon-only).
  - Topbar dengan **Search Bar & Popover Filter Minimalis** (`Module` / `Tryout` + kategori `TWK`, `TIU`, `TKP`, `SKD`) serta popover status langganan (`Welcome, {nama}`).
  - **Hero Banner Dinamis** yang bisa dikelola Admin (mendukung banyak slide, rotasi otomatis 5 detik, dan gambar kanan yang menyatu mulus dengan *CSS mask-image*).
  - **Circular Stats Grid** (otomatis berpindah tepat ke bawah Hero Banner saat layar diperkecil dan berada di kolom kanan saat layar penuh 100%).
  - **Card Upgrade to Pro** dengan 3 poin benefit utama.
- [x] **Modul Pembelajaran PDF Ala Scribd (`/dashboard/modules` & `/dashboard/modules/[slug]`)**:
  - Navigasi breadcrumb modern dengan tombol kembali (`< Dashboard / Modul Pembelajaran / ...`).
  - **Upload Supabase Storage (`/api/upload`)** dengan *auto-fallback* ke `public/uploads` dan `bodySizeLimit: "30mb"` agar bebas dari error batas 1 MB Server Actions.
  - **Admin CRUD Lengkap dari Card Modul**: Upload 1 file PDF per bab, import **Gambar Cover Card Biru** (menyatu ala Hero Banner di kartu modul & header modul), atur batas bab gratis, serta 4 tombol aksi di kartu (**Buka Modul**, **Edit & Bab**, **Jadikan Draft / Publish**, **Hapus** dengan modal konfirmasi).
  - **Pembaca PDF Terproteksi Ala Scribd (`ProtectedPdfViewer`)**: Tanpa sidebar daftar isi, merender halaman PDF ke `<canvas>` anti-download, menyambung seluruh bab otomatis ke bawah (*Continuous Scroll*), kontrol halaman & zoom vertikal di sisi kiri, tombol layar penuh, serta **Lembar Blur Paywall Anti-Inspect Element** saat mencapai bab premium.
- [x] **Halaman Katalog Awal Simulasi Tryout (`/dashboard/tryouts`)**:
  - Terhubung dengan filter Topbar dan navigasi breadcrumb bebas *hydration error*.

### 🚧 Sedang / Berikutnya
- [x] **Simulasi Tryout CAT (`/dashboard/tryouts` & `/dashboard/tryouts/[slug]`)**:
  - Admin: Buat paket tryout, tambah soal manual, dan **Import Soal dari Excel/CSV** dengan preview validasi.
  - Peserta: Antarmuka ujian CAT dengan timer hitung mundur, navigasi nomor soal, auto-submit, perhitungan skor otomatis (TWK/TIU/TKP), pembahasan soal, dan pembatasan kuota gratis (`freeAttemptLimit`).
- [x] **Billing Manual (`/dashboard/billing`)**:
  - Pilihan paket langganan, pembuatan invoice dengan kode unik 3 digit, upload bukti bayar, dan halaman verifikasi Admin (Approve/Reject) yang otomatis mengaktifkan `Subscription`.
- [x] **Web Chat Peserta & Admin (`/dashboard/chat`)**:
  - Kirim pesan dan lampiran bukti bayar untuk verifikasi manual serta konsultasi dengan alumni.
- [x] **Manajemen Peserta (`/dashboard/users`)**:
  - Daftar peserta, link WhatsApp langsung, ban/unban akun, dan pemberian akses premium manual oleh Admin.
- [x] **Ranking Tryout**:
  - Peserta yang telah melakukan tryout dapat melihat peringkat berapa nilai peserta dari peserta yang mengerjakan tryout yang sama.

---

## ❓ FAQ & Pemecahan Masalah

<details>
<summary><b>Apakah bisa login dengan Google sekaligus Email & Password?</b></summary>

Ya, keduanya sudah aktif. Pengguna dapat masuk dengan akun Google OAuth maupun mendaftar menggunakan email dan password.
</details>

<details>
<summary><b>Apakah peserta gratis bisa mengakali blur pada Bab Premium lewat Inspect Element?</b></summary>

Tidak bisa. Pengecekan dilakukan di server (`/dashboard/modules/[slug]/page.tsx`). Jika bab berstatus terkunci (`sortOrder > freeChapterLimit` dan peserta belum Premium), server mengosongkan `pdfUrl` dan isi bab sebelum dikirim ke browser. Lembar blur yang tampil di layar hanyalah kanvas siluet (`InspectProofLockedChapterSheet`).
</details>

<details>
<summary><b>Bagaimana jika SUPABASE_SERVICE_ROLE_KEY belum diisi saat development lokal?</b></summary>

Endpoint `/api/upload` akan otomatis menyimpan file PDF dan gambar ke dalam folder `public/uploads/modules/` sehingga fitur upload tetap berjalan 100% tanpa error di localhost.
</details>

<details>
<summary><b>Kenapa pembayaran menggunakan verifikasi manual terlebih dahulu?</b></summary>

Agar bebas biaya transaksi dan tidak memerlukan registrasi dokumen badan usaha di awal. Struktur tabel `orders` sudah disiapkan dengan `gateway_ref` sehingga integrasi payment gateway nantinya tidak mengubah data lama.
</details>

---

## 🤝 Kontribusi

1. Fork repository ini
2. Buat branch: `git checkout -b feat/nama-fitur`
3. Commit: `git commit -m "feat: deskripsi singkat"`
4. Push dan buka Pull Request

## 📄 Lisensi & Hak Cipta

<div align="center">

© Seluruh hak cipta dilindungi.

Dibuat dan dikembangkan oleh [**Alviansyah**](https://alviansyah.vercel.app/)

</div>
MANTAP


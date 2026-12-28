<div align="center">

# 🎓 Ainul Bimbel SKD Kedinasan & CPNS

### Platform Belajar & Tryout Online

**Modul PDF terproteksi, tryout CAT berwaktu dengan penilaian otomatis, dan bimbingan langsung bersama alumni.**<br/>
Akses gratis dan premium, diverifikasi admin.

<br/>

![Next.js](https://img.shields.io/badge/Next.js_16.4-App_Router-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React_19-UI-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-Styling-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma_7_&_Supabase-336791?style=for-the-badge&logo=postgresql&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-%E2%89%A5_20.19-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)

[Sekilas](#-sekilas) •
[Fitur](#-fitur-utama) •
[Arsitektur](#-arsitektur-sistem) •
[Billing](#-alur-pembayaran) •
[Keamanan](#-keamanan) •
[Instalasi](#-panduan-instalasi) •
[Roadmap](#-roadmap--progres) •
[FAQ](#-faq--pemecahan-masalah)

</div>

---

## ⚡ Sekilas

| | |
|---|---|
| 🎯 **Untuk siapa** | Pejuang SKD Sekolah Kedinasan & CPNS |
| 📚 **Belajar** | Modul PDF per bab, dibaca langsung di browser |
| ⏱️ **Latihan** | Tryout CAT: TWK, TIU, TKP, lengkap dengan pembahasan dan ranking |
| 💎 **Model akses** | Gratis terbatas → Premium lewat transfer manual + verifikasi admin |
| 👥 **Peran** | `PARTICIPANT` dan `ADMIN` dalam satu dashboard |

<!--
Tambahkan screenshot di sini, contoh:
## 📸 Tampilan
| Dashboard | Pembaca Modul | Tryout CAT |
|---|---|---|
| ![Dashboard](docs/dashboard.png) | ![Modul](docs/modul.png) | ![Tryout](docs/tryout.png) |
-->

---

## 📖 Tentang Proyek

Platform belajar daring yang menyatukan **materi, simulasi ujian, pembayaran, dan konsultasi** dalam satu tempat.

| Masalah | Solusi di aplikasi ini |
|---|---|
| Materi premium mudah disebarkan | Bab terkunci tidak pernah dikirim server ke peserta gratis |
| Bukti bayar tenggelam di percakapan | Bukti terikat ke order dan muncul otomatis di chat admin |
| Payment gateway butuh registrasi usaha | Mulai dari transfer manual, struktur `orders` siap untuk gateway |
| Peserta sulit mengukur kemampuan | Skor otomatis, pembahasan, dan peringkat per tryout |

---

## ✨ Fitur Utama

### 👤 Sisi Peserta

| Fitur | Deskripsi |
|---|---|
| 🔐 **Autentikasi** | Google OAuth atau Email & Password, lupa/reset password, onboarding biodata wajib (WhatsApp +62), keluar dari semua perangkat |
| 🏠 **Dashboard** | Hero Banner (geser otomatis 5 detik), progres melingkar, statistik skor, kartu modul dan tryout |
| 📚 **Modul Materi** | Pembaca PDF `<canvas>` ala Scribd, *continuous scroll*, zoom, layar penuh, blur paywall pada bab premium |
| 🔎 **Cari & Filter** | Pencarian di Topbar, filter `Module` / `Tryout` dan kategori `Semua`, `TWK`, `TIU`, `TKP`, `SKD` |
| ⏱️ **Tryout CAT** | Timer, navigasi nomor soal, auto-submit, skor berbobot, pembahasan |
| 🏆 **Ranking** | Peringkat nilai di antara peserta pada tryout yang sama |
| 💎 **Premium** | Pilih paket, unggah bukti bayar, pantau status order |
| 💬 **Chat Admin** | Klarifikasi pembayaran dan konsultasi dengan alumni |
| ⚙️ **Pengaturan** | Profil, keamanan akun, riwayat pengerjaan |

### 🧰 Sisi Admin

| Fitur | Deskripsi |
|---|---|
| 🖼️ **Hero Banner** | Tambah dan hapus slide pengumuman |
| 📖 **Modul & Bab** | 1 file PDF per bab, gambar cover, batas bab gratis, draft/publish |
| 📝 **Tryout & Soal** | Editor per soal dan import Excel/CSV dengan preview validasi |
| 🏷️ **Paket Harga** | Nama, harga, dan masa aktif |
| ✅ **Verifikasi Order** | Approve/reject bukti bayar, langganan aktif otomatis |
| 📥 **Inbox Chat** | Balas pesan peserta dalam satu tempat |
| 👥 **Kelola User** | Ban/unban, ubah role, akses premium manual, link WhatsApp, audit log |

---

## 🧱 Arsitektur Sistem

Satu project Next.js melayani halaman peserta, dashboard admin, dan API.

```mermaid
flowchart TD
    U(["👤 Peserta / 👨‍💼 Admin"]) --> N

    subgraph N["Next.js 16.4 (App Router)"]
        UI["Halaman & Komponen UI"]
        SA["Server Actions & Route Handler"]
        G["Auth Guard & Role Check<br/>Rate Limit & Lockout"]
        S["Server-Side Content Stripping"]
        UI --> SA --> G --> S
    end

    N --> DB[("PostgreSQL Supabase<br/>Prisma 7")]
    N --> ST[("Supabase Storage<br/>PDF, Cover, Bukti Bayar")]
```

### 🧩 Tech Stack

| Lapisan | Teknologi | Status |
|---|---|:---:|
| Framework | Next.js 16.4.6 (App Router + Turbopack) + TypeScript | ✅ |
| Styling | Tailwind CSS v4 | ✅ |
| Autentikasi | Auth.js v5 (`next-auth@beta`), `scrypt` + Google OAuth | ✅ |
| Database | PostgreSQL (Supabase) + Prisma 7 (`@prisma/adapter-pg`) | ✅ |
| Rate Limit | PostgreSQL + in-memory fast reject | ✅ |
| Storage | Supabase Storage (`tryout-files`) + fallback lokal | ✅ |
| PDF Reader | PDF.js Canvas + server-side paywall | ✅ |
| Animasi | Lottie (halaman 404 & Error) | ✅ |
| Import Soal | SheetJS (`xlsx` / CSV) | ✅ |
| Realtime Chat | Supabase Realtime (saat ini polling) | 🕓 |

### 💾 Desain Database

| Tabel | Fungsi | Kolom utama |
|---|---|---|
| `users` | Akun & profil | email, password_hash, role, whatsapp, institution, token_version, locked_until |
| `dashboard_banners` | Slide dashboard | heading, image_url, sort_order, is_active |
| `modules`, `module_chapters` | Modul & bab | slug, category, free_chapter_limit, pdf_url, is_published |
| `tryouts` | Paket soal CAT | duration_minutes, free_attempt_limit, free_question_limit |
| `questions`, `question_options` | Soal & opsi | type, is_correct, score |
| `tryout_attempts`, `attempt_answers` | Pengerjaan | score, status, answer |
| `plans`, `plan_items` | Paket premium | price, duration_days |
| `orders` | Invoice manual | invoice_no, unique_code, status, proof_url, gateway_ref |
| `subscriptions` | Hak akses premium | starts_at, ends_at, status |
| `conversations`, `messages` | Chat bantuan | order_id, attachment_url, read_at |
| `audit_logs` | Jejak aksi & progres | actor_id, action, target_type, target_id, meta |
| `rate_limit_buckets` | Rate limiter | key, count, expires_at |

---

## 🔑 Aturan Akses Konten

```mermaid
flowchart TD
    A(["Peserta membuka bab"]) --> B{"Bab termasuk<br/>kuota gratis?"}
    B -->|Ya| OK["✅ Server mengirim PDF"]
    B -->|Tidak| C{"Premium aktif<br/>atau Admin?"}
    C -->|Ya| OK
    C -->|Tidak| X["🔒 pdfUrl: null, body kosong<br/>Tampil blur + kartu Upgrade"]
```

---

## 💳 Alur Pembayaran

```mermaid
flowchart TD
    A(["🛒 Pilih Paket"]) --> B["📝 PENDING<br/>invoice + kode unik 3 digit"]
    B --> C["📤 Upload Bukti Bayar"]
    B -->|"Lewat batas waktu"| X["⌛ EXPIRED"]
    C --> D["⏳ WAITING_VERIFICATION"]
    D --> E{"👨‍💼 Keputusan Admin"}
    E -->|Approve| F["✅ PAID<br/>Subscription aktif otomatis"]
    E -->|Reject| G["❌ REJECTED<br/>alasan dikirim ke chat"]
```

| Status | Arti |
|---|---|
| `PENDING` | Invoice dibuat, menunggu bukti bayar |
| `WAITING_VERIFICATION` | Bukti terunggah, menunggu admin |
| `PAID` | Disetujui, langganan aktif |
| `REJECTED` | Ditolak, disertai alasan |
| `EXPIRED` | Melewati batas waktu bayar |

---

## 🧠 Keputusan Teknis

**1. Paywall ditegakkan di server, bukan di tampilan.**
Blur di layar hanyalah gambar siluet. Isi bab premium memang tidak ada di browser peserta gratis, sehingga Inspect Element tidak menemukan apa pun.

**2. Transfer manual dulu, gateway menyusul.**
Tanpa biaya transaksi dan registrasi usaha. Kolom `gateway_ref` disiapkan agar integrasi nanti tidak mengubah data lama.

**3. Rate limit cukup dengan PostgreSQL.**
Tidak perlu layanan tambahan seperti Redis, dengan penolakan cepat di memori sebagai lapisan awal.

**4. Upload tetap jalan tanpa konfigurasi Storage.**
Saat development, file otomatis disimpan ke `public/uploads`.

---

## 🔐 Keamanan

| Lapisan | Perlindungan |
|---|---|
| 🚦 **Lockout** | 5 kali gagal login mengunci akun 15 menit |
| 🔒 **Konten Premium** | URL PDF bab terkunci tidak pernah dikirim server |
| 🖱️ **Pencegah Salin** | Render `<canvas>`, klik kanan dan `Ctrl+S` / `Ctrl+P` diblokir |
| 🧑‍⚖️ **Role & Sesi** | Role dicek di setiap Server Action & API; `tokenVersion` mencabut semua sesi |
| 📎 **Upload** | Validasi sesi, role Admin untuk materi/banner, maksimal 25 MB |
| 🧾 **Audit Log** | Perubahan modul dan progres belajar tercatat |

---

## 🗂 Peta Halaman

| Rute | Fungsi |
|---|---|
| `/login`, `/register` | Masuk dan daftar |
| `/forgot-password`, `/reset-password` | Pemulihan akun |
| `/onboarding` | Biodata peserta baru |
| `/dashboard` | Ringkasan |
| `/dashboard/modules/[slug]` | Pembaca modul |
| `/dashboard/tryouts/[slug]` | Simulasi CAT |
| `/dashboard/billing` | Paket dan pembayaran |
| `/dashboard/chat` | Chat peserta & admin |
| `/dashboard/users` | Manajemen peserta (Admin) |
| `/dashboard/profile` | Pengaturan akun |
| `/api/upload` | Upload file |

---

## 🚀 Panduan Instalasi

### Prasyarat
- Node.js ≥ 20.19
- npm
- Project Supabase (PostgreSQL + Storage)

### Langkah

```bash
# 1. Clone repository
git clone <url-repository>
cd tryout-app

# 2. Pasang dependensi
npm install

# 3. Siapkan environment, lalu isi .env dan .env.local
cp .env.example .env

# 4. Migrasi database dan generate Prisma Client
npx prisma migrate dev
npx prisma generate

# 5. Jalankan
npm run dev
```

Buka `http://localhost:3000`.

### Konfigurasi Environment

```env
# .env
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."

# .env.local
AUTH_SECRET="..."
AUTH_GOOGLE_ID="..."
AUTH_GOOGLE_SECRET="..."
ADMIN_EMAILS="admin@contoh.com"
NEXT_PUBLIC_SUPABASE_URL="https://<project-ref>.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="..."
```

> ⚠️ Jangan pernah meng-commit file `.env` atau `.env.local`.

---

## 🎨 Panduan Desain UI

| Peran | Nilai |
|---|---|
| Biru utama (Deep Petrol Ocean) | `#0c4f82` → `#072c4d` → `#04182b` |
| Aksen / Badge / CTA | `#f04e18` |
| Font | Geist Sans |

- Sidebar melengkung (`rounded-tr-[44px]`) yang bisa di-*collapse*
- Topbar dengan search bar, filter, dan popover status akun
- Kartu **Upgrade to Pro** di kolom kanan dashboard
- Gambar banner dan modul menyatu halus lewat CSS `mask-image`

---

## 🧭 Roadmap & Progres

> 📅 Terakhir diperbarui: **28 Desember 2026**

- [x] Inisialisasi project dan skema database
- [x] Autentikasi, lockout, dan onboarding
- [x] Dashboard terpadu dan Hero Banner
- [x] Modul PDF dengan paywall
- [x] Tryout CAT, import soal, dan ranking
- [x] Billing manual dan verifikasi admin
- [x] Chat peserta & admin
- [x] Manajemen peserta, profil, halaman 404 & Error
- [ ] Chat realtime (Supabase Realtime)
- [ ] Integrasi payment gateway

---

## 🚧 Keterbatasan Saat Ini

- Proteksi PDF **mempersulit**, bukan mencegah sepenuhnya, penyalinan. Screenshot tetap bisa, dan bab yang boleh dibaca pengguna tetap terkirim ke browsernya.
- Pembayaran masih diverifikasi manual, jadi aktivasi bergantung pada kecepatan admin.
- Fallback `public/uploads` hanya untuk development. File di folder tersebut dapat diakses publik.

---

## ❓ FAQ & Pemecahan Masalah

<details>
<summary><b>Bisakah login dengan Google maupun Email & Password?</b></summary>

Bisa, keduanya aktif.
</details>

<details>
<summary><b>Bisakah blur bab premium diakali lewat Inspect Element?</b></summary>

Tidak. Pengecekan dilakukan di server (`/dashboard/modules/[slug]/page.tsx`), dan isi bab terkunci dikosongkan sebelum dikirim.
</details>

<details>
<summary><b>Bagaimana jika SUPABASE_SERVICE_ROLE_KEY belum diisi?</b></summary>

`/api/upload` menyimpan file ke `public/uploads/modules/` sehingga upload tetap berjalan di localhost.
</details>

<details>
<summary><b>Kenapa pembayaran masih manual?</b></summary>

Agar bebas biaya transaksi dan tidak perlu dokumen badan usaha di awal.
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

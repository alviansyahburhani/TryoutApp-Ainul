<div align="center">

# Ainul Bimbel SKD Kedinasan & CPNS

### Platform Belajar & Tryout Online

**Modul materi, tryout berwaktu dengan penilaian otomatis, dan bimbingan langsung dengan alumni**
dengan sistem akses gratis dan premium yang diverifikasi admin

<br/>

![Next.js](https://img.shields.io/badge/Next.js-App_Router-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-UI-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-Styling-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma-336791?style=for-the-badge&logo=postgresql&logoColor=white)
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

Aplikasi ini adalah **platform belajar daring** yang menggabungkan modul materi, tryout berwaktu, dan layanan konsultasi dalam satu tempat. Peserta dapat mencoba sebagian konten secara gratis, lalu membuka seluruh akses lewat paket premium. Dirancang dengan tiga prinsip utama:

| Prinsip | Penjelasan |
|---|---|
| 🔒 **Terstruktur & Aman** | Hak akses dicek di sisi server, bukan frontend. Skor dihitung di backend, dan aksi admin tercatat di audit log. |
| 💬 **Terhubung dengan Admin** | Bukti bayar terikat ke order dan otomatis muncul di chat admin, sehingga riwayat tidak tenggelam dalam percakapan. |
| 🧩 **Mudah Dikembangkan** | Tabel order dirancang agar payment gateway bisa dipasang kapan saja tanpa mengubah struktur data. |

> 💡 **Mengapa transfer manual dulu?**
> Gratis, tanpa registrasi bisnis, dan cepat dijalankan. Admin cukup memverifikasi bukti bayar, lalu langganan aktif otomatis.

---

## ✨ Fitur Utama

### 👤 Sisi Peserta

| Fitur | Deskripsi |
|---|---|
| 🔐 **Autentikasi** | Login, register, lupa/reset password, onboarding, dan ganti password. |
| 🏠 **Dashboard** | Daftar modul dan tryout dengan label **Gratis** / **Premium**. |
| 📚 **Modul Materi** | Teks kaya, PDF, dan video YouTube, dengan batas bab gratis per modul. |
| ⏱️ **Tryout Berwaktu** | Timer, auto-submit, penilaian otomatis (termasuk skor berbobot), hasil, dan pembahasan. |
| 💎 **Premium** | Pilih paket, unggah bukti bayar, dan pantau status order. |
| 💬 **Chat Admin** | Komunikasi langsung untuk klarifikasi pembayaran dan bimbingan. |
| ⚙️ **Pengaturan** | Profil, keamanan akun, dan riwayat pengerjaan. |

### 🛠️ Sisi Admin

| Fitur | Deskripsi |
|---|---|
| 📊 **Statistik** | Ringkasan peserta, order, dan aktivitas. |
| 📖 **Kelola Modul** | CRUD modul dan bab, drag-and-drop urutan, draft/publish. |
| 📝 **Kelola Tryout & Soal** | Editor per soal (TipTap + KaTeX) dan **import Excel/CSV** dengan preview dan validasi. |
| 🏷️ **Paket Harga** | Atur nama, harga, dan masa aktif paket. |
| ✅ **Verifikasi Order** | Approve/reject bukti bayar, langganan dibuat otomatis. |
| 📥 **Inbox Chat** | Balas pesan peserta dalam satu tempat. |
| 👥 **Kelola User** | Ban pengguna, ubah role, dan telusuri audit log. |

---

## 🧰 Tech Stack

| Lapisan | Teknologi | Status |
|---|---|:---:|
| Framework | Next.js (App Router) + TypeScript | ✅ |
| Styling | Tailwind CSS | ✅ |
| Autentikasi | Email + password; Google OAuth (Auth.js / Supabase Auth) | ✅ / 🕓 |
| Database | PostgreSQL + Prisma ORM | 🕓 |
| Rate limit | Berbasis PostgreSQL Supabase (rate_limit_buckets) + In-Memory Fast Reject (5x/menit) | ✅ |
| Anti-bot | Cloudflare Turnstile (opsional) | 🕓 |
| Storage | Cloudflare R2 / Supabase Storage / S3 | 🕓 |
| Realtime chat | Supabase Realtime / Pusher / Socket.io (awal: polling 5 detik) | 🕓 |
| Editor konten | TipTap + KaTeX | 🕓 |
| Import soal | SheetJS (`xlsx`) | 🕓 |

> ✅ dipakai  •  🕓 direncanakan

> 💡 **Opsi paling praktis untuk skala kampus:** Supabase (Auth + Postgres + Storage + Realtime dalam satu layanan) dipadukan dengan Next.js.

---

## 🏗️ Arsitektur Sistem

Satu project Next.js melayani halaman peserta, dashboard admin, dan API sekaligus.

```
┌──────────────────────────────────────────────┐
│            Peserta / Admin (Browser)         │
└───────────────────────┬──────────────────────┘
                        │
┌───────────────────────▼──────────────────────┐
│              Next.js (App Router)            │
│  ├─ Halaman & komponen UI                    │
│  └─ Route Handler / Server Action            │
│       ├─ Middleware auth & role              │
│       ├─ Rate limit                          │
│       └─ Logika akses & penilaian            │
└──────┬─────────────────┬──────────────┬──────┘
       │                 │              │
┌──────▼──────┐   ┌──────▼──────┐  ┌────▼─────┐
│ PostgreSQL  │   │   Storage   │  │  Redis   │
│  (Prisma)   │   │ bukti bayar │  │   rate   │
│             │   │  PDF, gambar│  │   limit  │
└─────────────┘   └─────────────┘  └──────────┘
```

### 🗄️ Desain Database

| Tabel | Fungsi | Kolom utama |
|---|---|---|
| `users` | Akun | email, role (`ADMIN`/`PARTICIPANT`), is_banned |
| `plans`, `plan_items` | Paket premium dan cakupannya | price, duration_days |
| `orders` | Invoice | invoice_no, unique_code, method, status, proof_url, gateway_ref |
| `subscriptions` | Hak akses premium | starts_at, ends_at, status |
| `modules`, `module_chapters` | Materi | free_chapter_limit, content, pdf_url, video_url |
| `tryouts` | Paket soal | duration_minutes, free_attempt_limit, free_question_limit |
| `questions`, `question_options` | Soal dan opsi | type, is_correct, score |
| `tryout_attempts`, `attempt_answers` | Pengerjaan | score, status, answer |
| `conversations`, `messages` | Chat | order_id, attachment_url, read_at |
| `audit_logs` | Jejak aksi admin | actor_id, action, target, meta |

### 🔑 Aturan Akses Konten

```text
canAccessChapter(user, chapter):
  bab ≤ free_chapter_limit                → boleh
  subscription aktif mencakup modul ini   → boleh
  selain itu                              → halaman "Upgrade ke Premium"

canStartTryout(user, tryout):
  jumlah attempt < free_attempt_limit     → boleh
  subscription aktif                      → boleh
  selain itu                              → arahkan ke billing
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

> 💡 **Tips:** tambahkan **kode unik** pada nominal (mis. Rp50.000 menjadi Rp50.127) agar admin mudah mencocokkan dengan mutasi rekening.

---

## 📥 Import Soal

Admin mengunduh template, mengisinya, lalu mengunggah. Sistem menampilkan **preview dan validasi** (kunci kosong, opsi kurang, dan sebagainya) sebelum data disimpan.

| Kolom | Keterangan |
|---|---|
| `no`, `section` | Nomor soal dan kategori (mis. TWK/TIU/TKP) |
| `soal` | Isi pertanyaan |
| `A` – `E` | Pilihan jawaban |
| `kunci` | Jawaban benar |
| `skor_A..E` | Opsional, untuk soal berbobot |
| `pembahasan`, `gambar_url` | Penjelasan dan gambar pendukung |

---

## 🎨 Panduan Desain UI

| Peran | Warna |
|---|---|
| Biru utama (gradasi sidebar) | `#0c4f82` → `#072c4d` → `#04182b` |
| Aksen / CTA | `#f25c22` (oranye) |

Ciri layout: sidebar melengkung (`rounded-tr-[44px]`), topbar putih, serta card **Upgrade to Pro** di sidebar dengan tiga benefit (full akses soal tryout, modul update full akses, bimbingan langsung dengan alumni kedinasan).

---

## 🛡️ Keamanan

| Lapisan | Perlindungan |
|---|---|
| 🚦 **Rate limit** | Endpoint login/callback, submit jawaban, kirim chat, dan upload dibatasi per IP/user. |
| 🧑‍⚖️ **Role & ban** | Setiap route admin mengecek role, dan akun ber-`is_banned` ditolak. |
| 📎 **Upload** | Validasi tipe dan ukuran file bukti bayar dan lampiran. |
| 🧾 **Audit log** | Approve/reject, import soal, dan aksi admin lain tercatat. |
| 🤖 **Anti-bot** | Cloudflare Turnstile di halaman login (opsional). |
| 🔑 **Akses server-side** | Pengecekan premium dan penilaian tidak pernah bergantung pada frontend. |

---

## 🚀 Panduan Instalasi Cepat

### Prasyarat
- Node.js ≥ 20
- npm / pnpm / yarn
- PostgreSQL (lokal atau cloud)

### Langkah

```bash
# 1. Clone repository
git clone <url-repository>
cd <nama-project>

# 2. Pasang dependensi
npm install

# 3. Salin dan isi environment
cp .env.example .env

# 4. Jalankan migrasi database
npx prisma migrate dev

# 5. Jalankan mode pengembangan
npm run dev
```

Buka `http://localhost:3000`.

### Konfigurasi Environment

```env
# Database
DATABASE_URL=

# Auth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Rate limit
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# Storage
STORAGE_BUCKET=
STORAGE_KEY=
```

> ⚠️ Jangan pernah meng-commit file `.env`.

### Script

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Mode pengembangan |
| `npm run build` | Build produksi |
| `npm run start` | Menjalankan hasil build |
| `npm run lint` | Pengecekan lint |

---

## 🗺️ Roadmap & Progres

> 📅 Terakhir diperbarui: **29 November 2026**
> 📍 Posisi saat ini: **UI dasar dan autentikasi selesai, berikutnya halaman Modul Materi (`/dashboard/modules`).**

### ✅ Selesai
- [x] Inisialisasi Next.js + TypeScript
- [x] Autentikasi dasar (login, register, forgot/reset password, onboarding, ganti password)
- [x] Layout dashboard: sidebar melengkung dan topbar putih
- [x] Palet biru konsisten di semua halaman
- [x] Card "Upgrade to Pro" dengan 3 benefit
- [x] Sapaan "Welcome, {nama}" di topbar
- [x] Menu "Pengaturan" (profil dan keamanan)
- [x] Halaman 404 dan error

### 🚧 Sedang / Berikutnya
- [ ] Halaman daftar modul `/dashboard/modules`
- [ ] Halaman baca modul
- [ ] Responsif mobile untuk sidebar dan topbar

### 📋 Backlog

| Area | Pekerjaan |
|---|---|
| 🧱 **Fondasi** | PostgreSQL + Prisma dan migrasi, Google OAuth, middleware role, rate limit, storage, Turnstile |
| 📖 **Modul (admin)** | CRUD modul dan bab, TipTap + KaTeX, upload PDF, embed YouTube, drag-and-drop, draft/publish |
| 📝 **Tryout (admin)** | CRUD tryout/soal/opsi, import Excel/CSV, preview dan validasi, bank soal |
| 👤 **Peserta** | Dashboard gratis/premium, `canAccessChapter`, `canStartTryout`, tryout berwaktu, hasil dan pembahasan, riwayat |
| 💳 **Billing** | CRUD paket, order dengan kode unik, upload bukti, verifikasi admin, subscription otomatis, order kedaluwarsa, payment gateway |
| 💬 **Chat & Admin** | Chat peserta, inbox admin, pesan otomatis bukti bayar, realtime, statistik, kelola user, audit log |
| 🚢 **Finishing** | Pengujian alur utama, deploy, seed data contoh |

---

## ❓ FAQ & Pemecahan Masalah

<details>
<summary><b>Bisakah login hanya dengan Google?</b></summary>

Rancangan awal memakai Google OAuth, tetapi autentikasi yang sudah dibuat saat ini memakai email dan password. Google OAuth masih ada di backlog dan bisa ditambahkan di samping login email.
</details>

<details>
<summary><b>Kenapa pembayaran tidak otomatis?</b></summary>

Tahap awal memakai transfer manual dengan verifikasi admin agar bebas biaya dan tanpa registrasi bisnis. Struktur tabel `orders` sudah disiapkan untuk payment gateway sehingga migrasi nanti tidak mengubah data lama.
</details>

<details>
<summary><b>Peserta tidak bisa membuka bab atau tryout tertentu.</b></summary>

Periksa `free_chapter_limit` / `free_attempt_limit`, lalu pastikan peserta punya langganan aktif (`ends_at` belum lewat) yang mencakup modul atau tryout tersebut.
</details>

<details>
<summary><b>Import soal ditolak saat validasi.</b></summary>

Pastikan kolom `kunci` terisi, minimal dua opsi tersedia, dan kunci sesuai dengan label opsi yang ada. Perbaiki baris yang ditandai pada preview, lalu unggah ulang.
</details>

---

## 🤝 Kontribusi

1. Fork repository ini
2. Buat branch: `git checkout -b feat/nama-fitur`
3. Commit: `git commit -m "feat: deskripsi singkat"`
4. Push dan buka Pull Request

## 📄 Lisensi

Tentukan lisensi project (mis. MIT) lalu tambahkan file `LICENSE`.

<div align="center">

📜 Lisensi & Hak Cipta

© Seluruh hak cipta dilindungi.

<div align="center"> <br/>

Dibuat dan dikembangkan oleh Alviansyah

<<<<<<< HEAD
</div>
=======
</div>
>>>>>>> 2093995 (Update Dashboard and Module Admin,User)

<div align="center">

# Ainul Bimbel SKD Kedinasan & CPNS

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

[Latar Belakang](#latar-belakang) •
[Peran](#peran-pengguna) •
[Hasil](#hasil-yang-dibangun) •
[Cara Kerja Kode](#cara-kerja-kode) •
[Keamanan](#keamanan) •
[Menjalankan](#menjalankan-proyek)

</div>

---

## Latar Belakang

Persiapan SKD Sekolah Kedinasan dan CPNS membutuhkan dua hal yang berjalan bersamaan: materi untuk dipelajari dan latihan soal yang menyerupai ujian sebenarnya. Di sisi pengelola bimbel, materi premium harus terlindungi, pembayaran harus mudah diverifikasi, dan perkembangan peserta harus dapat dipantau.

Ainul Bimbel menyatukan semua kebutuhan tersebut dalam satu aplikasi web. Peserta dapat mencoba sebagian materi dan tryout secara gratis, lalu membuka akses penuh dengan berlangganan paket premium. Pengelola mengatur seluruh konten, paket, dan peserta dari dashboard yang sama.

## Peran Pengguna

Pengunjung yang belum masuk hanya dapat melihat halaman publik, mendaftar, dan masuk. Setelah punya akun, ada empat tingkat akses.

**Peserta gratis** dapat mencoba materi dan tryout sebatas kuota pratinjau.

**Peserta gratis bersyarat** telah memenuhi syarat sebuah paket tanpa biaya dan disetujui admin. Aksesnya terbuka hanya untuk tryout yang termasuk dalam paket tersebut, sampai masa aktifnya habis. Modul premium tetap terkunci.

**Peserta Pro** memiliki langganan penuh, sehingga seluruh modul dan tryout yang sudah diterbitkan dapat diakses sampai masa aktif berakhir.

**Admin** mengelola konten, paket, pembayaran, peserta, chat, dan tampilan halaman depan. Peran ini diberikan lewat daftar `ADMIN_EMAILS` atau diubah oleh admin lain.

## Hasil yang Dibangun

### Akun dan Akses Peserta

Peserta dapat mendaftar dengan email dan password atau langsung masuk memakai akun Google. Fitur lupa dan reset password juga tersedia. Peserta baru diarahkan mengisi biodata, yaitu nama lengkap, jenis kelamin, nomor WhatsApp, instansi, dan domisili, sehingga pengelola memiliki data yang lengkap sejak awal. Dari halaman pengaturan, peserta dapat memperbarui profil, mengganti password, dan keluar dari semua perangkat sekaligus.

### Dashboard

Setelah masuk, peserta melihat ringkasan belajarnya: progres dalam bentuk lingkaran, statistik skor, serta kartu modul dan tryout. Di bagian atas terdapat banner pengumuman yang berganti setiap 5 detik dan dapat dikelola admin. Pencarian dan filter kategori TWK, TIU, TKP, dan SKD berada di topbar agar materi cepat ditemukan.

### Modul Materi

Materi dibaca langsung di browser lewat pembaca PDF bergaya Scribd. Seluruh bab tersambung dalam satu gulungan, dilengkapi pengatur halaman, zoom, dan mode layar penuh. Ketika peserta gratis sampai pada bab premium, yang tampil adalah lembar buram berisi ajakan berlangganan.

Admin mengunggah satu file PDF untuk setiap bab, memasang gambar sampul, menentukan jumlah bab gratis, dan memilih apakah modul diterbitkan atau disimpan sebagai draf.

Perlu atau tidaknya sebuah bab dikunci ditentukan di server. PDF modul tidak dibuka lewat alamat file biasa, melainkan dialirkan sedikit demi sedikit (maksimal 2 MB per potongan) oleh API yang memeriksa sesi, status blokir, dan langganan pada setiap permintaan.

```mermaid
flowchart TD
    A(["Peserta membuka bab"]) --> B{"Bab termasuk<br/>kuota gratis?"}
    B -->|Ya| OK["Server mengirim materi"]
    B -->|Tidak| C{"Pro aktif<br/>atau Admin?"}
    C -->|Ya| OK
    C -->|Tidak| X["Teks, PDF, dan video dikosongkan<br/>Tampil ajakan berlangganan"]
```

### Tryout CAT

Simulasi ujian berjalan dengan hitung mundur, navigasi nomor soal, dan pengumpulan otomatis saat waktu habis. Skor dihitung otomatis, termasuk penilaian berbobot, lalu peserta dapat mempelajari pembahasan setiap soal. Peringkat memperlihatkan posisi nilai peserta di antara peserta lain pada tryout yang sama. Kuota percobaan gratis dapat dibatasi.

Batas waktu dipegang server, bukan hanya penghitung di layar. Jawaban yang masuk lebih dari 30 detik setelah tenggat akan ditolak, dan penilaian hanya mencakup soal yang memang boleh diakses peserta. Untuk tryout yang masuk paket gratis bersyarat, soal tidak dikirim sama sekali kepada peserta yang belum berhak.

Admin dapat menulis soal satu per satu atau mengimpornya dari Excel dan CSV, dengan pratinjau serta validasi sebelum disimpan.

### Langganan dan Pembayaran

Ada dua jalur untuk membuka akses. Pada **paket berbayar**, peserta melengkapi profil, memilih paket dan metode pembayaran, menerima invoice, lalu mengunggah bukti transfer. Pada **paket gratis bersyarat**, peserta mengunggah bukti bahwa syarat paket sudah dipenuhi, dan tercatat sebagai order senilai Rp 0.

Keduanya diverifikasi admin. Bukti terikat ke order dan muncul di chat admin. Setelah disetujui, langganan aktif otomatis, dan perpanjangan paket Pro ditambahkan di atas masa aktif yang masih berjalan. Order gratis tidak dihitung dalam laporan pendapatan dan tidak menghalangi peserta untuk naik ke Pro. Sistem juga mencegah persetujuan ganda dan klaim dobel untuk paket yang sama.

```mermaid
flowchart TD
    A(["Peserta memilih paket"]) --> B{"Jenis paket"}
    B -->|Berbayar| C["Invoice dibuat"]
    C --> D["Unggah bukti transfer"]
    B -->|Gratis bersyarat| E["Unggah bukti syarat"]
    D --> W["Menunggu verifikasi"]
    E --> W
    W --> F{"Keputusan admin"}
    F -->|Setuju| G["Langganan aktif"]
    F -->|Tolak| H["Order ditolak beserta alasan"]
```

Invoice dan kartu anggota dapat dibuat dalam bentuk PDF.

### Komunikasi dan Pengelolaan

Peserta dapat bertanya soal pembayaran atau berkonsultasi dengan alumni melalui chat di dalam aplikasi. Di sisi admin, semua pesan masuk ke satu kotak pesan. Admin juga dapat mengatur paket harga, memblokir atau memulihkan akun, mengubah peran, memberi akses premium secara manual, menghubungi peserta lewat WhatsApp, dan menelusuri catatan aktivitas. Banner serta isi halaman depan juga dapat diubah dari dashboard tanpa menyentuh kode.

## Cara Kerja Kode

Aplikasi ini adalah satu proyek Next.js 16 (App Router) dengan TypeScript dan Tailwind CSS v4. Halaman dirender di server, perubahan data dilakukan lewat **Server Actions**, dan kebutuhan seperti unggah file, streaming PDF, serta sinkronisasi chat ditangani **Route Handlers**. Autentikasi memakai Auth.js v5, sedangkan data disimpan di PostgreSQL melalui Prisma 7.

```mermaid
flowchart TD
    U(["Pengunjung, Peserta, Admin"]) --> P["Halaman Next.js"]
    P --> A["Server Actions dan API"]
    A --> G["Pemeriksaan sesi, peran, dan langganan"]
    G --> DB[("PostgreSQL")]
    G --> ST[("Penyimpanan file<br/>lokal atau Supabase")]
```

### Susunan Folder

```text
src/
├── auth.ts, auth.config.ts   konfigurasi login dan sesi
├── proxy.ts                  penyaring permintaan sebelum sampai ke halaman
├── app/
│   ├── actions/              logika bisnis (Server Actions)
│   ├── api/                  auth, upload, modul PDF, chat
│   ├── uploads/              penyaji gambar dan bukti unggahan
│   ├── dashboard/            halaman peserta dan sebagian pengelolaan
│   └── admin/                halaman khusus admin
├── components/               komponen antarmuka per fitur
└── lib/                      penjaga akses, penyimpanan, billing, email
prisma/schema.prisma          rancangan basis data
```

### Penentuan Hak Akses

Bagian terpenting ada di `src/lib/auth-guard.ts`. Fungsi `requireAuthUser()` membaca peran, status blokir, dan langganan langsung dari basis data, bukan mempercayai kiriman browser. Hasilnya dua penanda yang sengaja dipisah: `isPremium` untuk akses penuh (Pro atau admin), dan `unlockedTryoutIds` untuk daftar tryout yang dibuka oleh paket gratis bersyarat. Aturan pembeda keduanya berada di `src/lib/subscription-access.ts`. Tindakan admin dijaga oleh `requireAdminUser()`.

### Penyimpanan File

Secara bawaan file disimpan di volume lokal (`STORAGE_LOCAL_DIR`), dengan Supabase Storage sebagai pilihan lewat `STORAGE_PROVIDER=supabase`. Endpoint `/api/upload` mewajibkan login, membatasi unggahan modul dan banner untuk admin, memeriksa isi asli file (bukan hanya ekstensinya), lalu menyimpannya dengan nama acak. Batas ukurannya 4 MB untuk gambar dan 25 MB untuk PDF.

### Rancangan Data

Basis data dikelompokkan menurut fungsinya. Data akun disimpan di `users`. Konten belajar berada di `modules` dan `module_chapters`, sementara ujian memakai `tryouts`, `questions`, `question_options`, `tryout_attempts`, dan `attempt_answers`. Urusan langganan ditangani oleh `plans`, `plan_items`, `orders`, dan `subscriptions`. Tabel `conversations` dan `messages` menyimpan chat, `dashboard_banners` menyimpan banner, pengaturan halaman depan disimpan tersendiri, `audit_logs` mencatat aktivitas, dan `rate_limit_buckets` membatasi permintaan berulang.

## Keamanan

Akun terkunci 15 menit setelah 5 kali gagal masuk, disertai pembatasan percobaan per alamat IP dan email. Status blokir, peran, dan versi sesi diperiksa ulang ke basis data setiap 3 menit, sehingga pemblokiran dan keluar paksa berlaku pada sesi yang sedang berjalan. Saat pemilik email masuk lewat Google, password yang pernah didaftarkan tanpa verifikasi atas email tersebut dihapus.

Alamat pengalihan setelah login hanya boleh berupa jalur di dalam aplikasi. Peserta hanya dapat membaca dan mengirim pesan pada percakapannya sendiri, dan folder bukti unggahan tidak dapat dibuka tanpa login.

Perlindungan konten dilakukan di server. Meski begitu, tangkapan layar tetap bisa dilakukan, dan materi yang boleh dibaca pengguna tetap terkirim ke browsernya.

## Menjalankan Proyek

Siapkan Node.js 20.19 atau lebih baru, npm, dan database PostgreSQL (misalnya Supabase), lalu jalankan:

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

Isi variabel lingkungan berikut, kemudian buka `http://localhost:3000`.

```env
# .env
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."

# Penyimpanan file
STORAGE_LOCAL_DIR="./storage_uploads"
# STORAGE_PROVIDER="supabase"

# .env.local
AUTH_SECRET="..."
AUTH_GOOGLE_ID="..."
AUTH_GOOGLE_SECRET="..."
ADMIN_EMAILS="admin@contoh.com"
NEXT_PUBLIC_SUPABASE_URL="https://<project-ref>.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="..."
```

Jangan pernah meng-commit file `.env` atau `.env.local`. Variabel Supabase hanya diperlukan jika memakai Supabase Storage.

Sebelum mengirim perubahan, jalankan pemeriksaan kode:

```bash
npx tsc --noEmit
npm run lint
```

### Deployment dengan Docker

Proyek menyediakan `Dockerfile` berbasis Node.js 22. Jalankan di belakang reverse proxy yang menangani HTTPS, setel `AUTH_TRUST_HOST=true`, dan pasang volume permanen pada `/app/storage_uploads` agar file unggahan tidak hilang saat container diganti.

## Kontribusi

1. Fork repository ini
2. Buat branch: `git checkout -b feat/nama-fitur`
3. Commit: `git commit -m "feat: deskripsi singkat"`
4. Push dan buka Pull Request

## Lisensi & Hak Cipta

<div align="center">

© Seluruh hak cipta dilindungi.

Dibuat dan dikembangkan oleh [**Alviansyah**](https://alviansyah.vercel.app/)

</div>

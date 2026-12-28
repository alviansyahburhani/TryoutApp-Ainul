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
[Hasil](#hasil-yang-dibangun) •
[Arsitektur](#arsitektur-sistem) •
[Keamanan](#keamanan) •
[Instalasi](#menjalankan-proyek)

</div>

---

## Latar Belakang

Persiapan SKD Sekolah Kedinasan dan CPNS membutuhkan dua hal yang berjalan bersamaan: materi untuk dipelajari dan latihan soal yang menyerupai ujian sebenarnya. Di sisi pengelola bimbel, materi premium harus terlindungi, pembayaran harus mudah diverifikasi, dan perkembangan peserta harus dapat dipantau.

Ainul Bimbel menyatukan semua kebutuhan tersebut dalam satu aplikasi web. Peserta dapat mencoba sebagian materi dan tryout secara gratis, lalu membuka akses penuh dengan berlangganan paket premium. Pengelola mengatur seluruh konten, paket, dan peserta dari dashboard yang sama.

## Hasil yang Dibangun

### Akun dan Akses Peserta

Peserta dapat mendaftar dengan email dan password atau langsung masuk memakai akun Google. Fitur lupa dan reset password juga tersedia. Peserta baru diarahkan mengisi biodata, yaitu nama lengkap, jenis kelamin, nomor WhatsApp, instansi, dan domisili, sehingga pengelola memiliki data yang lengkap sejak awal. Dari halaman pengaturan, peserta dapat memperbarui profil, mengganti password, dan keluar dari semua perangkat sekaligus.

### Dashboard

Setelah masuk, peserta melihat ringkasan belajarnya: progres dalam bentuk lingkaran, statistik skor, serta kartu modul dan tryout. Di bagian atas terdapat banner pengumuman yang berganti setiap 5 detik dan dapat dikelola admin. Pencarian dan filter kategori TWK, TIU, TKP, dan SKD berada di topbar agar materi cepat ditemukan.

### Modul Materi

Materi dibaca langsung di browser lewat pembaca PDF bergaya Scribd. Seluruh bab tersambung dalam satu gulungan, dilengkapi pengatur halaman, zoom, dan mode layar penuh. Ketika peserta gratis sampai pada bab premium, yang tampil adalah lembar buram berisi ajakan berlangganan.

Admin mengunggah satu file PDF untuk setiap bab, memasang gambar sampul, menentukan jumlah bab gratis, dan memilih apakah modul diterbitkan atau disimpan sebagai draf.

```mermaid
flowchart TD
    A(["Peserta membuka bab"]) --> B{"Bab termasuk<br/>kuota gratis?"}
    B -->|Ya| OK["Server mengirim PDF"]
    B -->|Tidak| C{"Premium aktif<br/>atau Admin?"}
    C -->|Ya| OK
    C -->|Tidak| X["pdfUrl: null, body kosong<br/>Tampil blur + kartu Upgrade"]
```

### Tryout CAT

Simulasi ujian berjalan dengan hitung mundur, navigasi nomor soal, dan pengumpulan otomatis saat waktu habis. Skor dihitung otomatis, termasuk penilaian berbobot, lalu peserta dapat mempelajari pembahasan setiap soal. Peringkat memperlihatkan posisi nilai peserta di antara peserta lain pada tryout yang sama. Kuota percobaan gratis dapat dibatasi.

Admin dapat menulis soal satu per satu atau mengimpornya dari Excel dan CSV, dengan pratinjau serta validasi sebelum disimpan.

### Langganan dan Pembayaran

Peserta memilih paket, menerima invoice dengan kode unik 3 digit, lalu mengunggah bukti transfer. Bukti tersebut terikat ke order dan muncul di chat admin, sehingga tidak tenggelam dalam percakapan. Begitu admin menyetujui, langganan aktif otomatis. Jika ditolak, peserta menerima alasannya lewat chat, dan order yang melewati batas waktu bayar ditandai kedaluwarsa.

```mermaid
flowchart TD
    A(["Pilih Paket"]) --> B["PENDING<br/>invoice + kode unik 3 digit"]
    B --> C["Upload Bukti Bayar"]
    B -->|"Lewat batas waktu"| X["EXPIRED"]
    C --> D["WAITING_VERIFICATION"]
    D --> E{"Keputusan Admin"}
    E -->|Approve| F["PAID<br/>Subscription aktif otomatis"]
    E -->|Reject| G["REJECTED<br/>alasan dikirim ke chat"]
```

### Komunikasi dan Pengelolaan

Peserta dapat bertanya soal pembayaran atau berkonsultasi dengan alumni melalui chat di dalam aplikasi. Di sisi admin, semua pesan masuk ke satu kotak pesan. Admin juga dapat mengatur paket harga, memblokir atau memulihkan akun, mengubah peran, memberi akses premium secara manual, menghubungi peserta lewat WhatsApp, dan menelusuri catatan aktivitas.

## Arsitektur Sistem

Aplikasi dibangun sebagai satu proyek Next.js 16.4 (App Router) dengan TypeScript dan Tailwind CSS v4, yang melayani halaman peserta, dashboard admin, dan API sekaligus. Autentikasi memakai Auth.js v5. Data disimpan di PostgreSQL Supabase dan diakses melalui Prisma 7, sedangkan file PDF, gambar, dan bukti bayar ditempatkan di Supabase Storage. Pembaca materi memakai PDF.js, impor soal memakai SheetJS, dan chat diperbarui dengan polling.

```mermaid
flowchart TD
    U(["Peserta / Admin"]) --> N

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

### Rancangan Data

Basis data dikelompokkan menurut fungsinya. Data akun disimpan di `users`. Konten belajar berada di `modules` dan `module_chapters`, sementara ujian memakai `tryouts`, `questions`, `question_options`, `tryout_attempts`, dan `attempt_answers`. Urusan langganan ditangani oleh `plans`, `plan_items`, `orders`, dan `subscriptions`. Tabel `conversations` dan `messages` menyimpan chat, `dashboard_banners` menyimpan banner, `audit_logs` mencatat aktivitas, dan `rate_limit_buckets` membatasi permintaan berulang.

## Keamanan

Hak akses diperiksa di server, bukan di tampilan. Alamat PDF dan isi bab yang terkunci tidak pernah dikirim ke browser peserta gratis, sehingga Inspect Element tidak dapat membukanya. Halaman PDF digambar ke `<canvas>`, sementara klik kanan serta pintasan simpan dan cetak diblokir.

Akun terkunci selama 15 menit setelah 5 kali gagal masuk. Setiap Server Action dan API memeriksa peran pengguna, pencabutan sesi dilakukan lewat `tokenVersion`, dan unggahan divalidasi dengan batas ukuran 25 MB.

Perlu dicatat, perlindungan PDF hanya mempersulit penyalinan. Tangkapan layar tetap bisa dilakukan, dan bab yang boleh dibaca pengguna tetap terkirim ke browsernya.

## Menjalankan Proyek

Siapkan Node.js 20.19 atau lebih baru, npm, dan sebuah proyek Supabase, lalu jalankan:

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

# .env.local
AUTH_SECRET="..."
AUTH_GOOGLE_ID="..."
AUTH_GOOGLE_SECRET="..."
ADMIN_EMAILS="admin@contoh.com"
NEXT_PUBLIC_SUPABASE_URL="https://<project-ref>.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="..."
```

Jangan pernah meng-commit file `.env` atau `.env.local`. Saat pengembangan lokal tanpa konfigurasi Storage, unggahan otomatis disimpan ke `public/uploads`. Folder ini dapat diakses publik, jadi jangan dipakai untuk produksi.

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

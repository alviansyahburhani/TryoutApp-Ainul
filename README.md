<div align="center">
🎓 Nama Project

Platform belajar online: modul materi, tryout berwaktu, dan bimbingan langsung dengan alumni.

Tampilkan Gambar Tampilkan Gambar Tampilkan Gambar Tampilkan Gambar Tampilkan Gambar

</div>
Daftar Isi
Tentang Project
Fitur Utama
Tech Stack
Memulai
Konfigurasi Environment
Arsitektur
Alur Pembayaran
Desain Database
Aturan Akses Konten
Import Soal
Panduan Desain UI
Keamanan
Roadmap & Progres
Kontribusi
Lisensi
Tentang Project

Platform ini membantu peserta belajar secara terstruktur: membaca modul, mengerjakan tryout dengan timer dan penilaian otomatis, lalu berkonsultasi langsung dengan admin atau alumni. Sebagian konten gratis, sisanya terbuka lewat paket premium yang diverifikasi admin.

Ganti Nama Project dan jenis tryout (UTBK, CPNS, kedinasan, dll.) sesuai target pengguna. Jenis tryout memengaruhi sistem penilaian (mis. skor berbobot untuk TKP).

Fitur Utama
Peserta
Autentikasi: login, register, lupa/reset password, onboarding, ganti password
Dashboard modul dan tryout dengan label Gratis / Premium
Membaca modul (teks kaya, PDF, video YouTube)
Tryout dengan timer, auto-submit, hasil, dan pembahasan
Pembelian paket premium dengan upload bukti bayar
Chat dengan admin
Profil dan riwayat pengerjaan
Admin
Statistik ringkas
Kelola modul dan bab (drag-and-drop, draft/publish)
Kelola tryout dan soal, termasuk import Excel/CSV
Kelola paket harga
Verifikasi order (approve/reject)
Inbox chat
Kelola user (ban, ubah role) dan audit log
Tech Stack
Lapisan	Teknologi	Status
Framework	Next.js (App Router) + TypeScript	Dipakai
Autentikasi	Email + password; Google OAuth via Auth.js / Supabase Auth	Email dipakai, Google direncanakan
Database	PostgreSQL + Prisma ORM	Direncanakan
Rate limit	Upstash Redis + @upstash/ratelimit	Direncanakan
Anti-bot	Cloudflare Turnstile (opsional)	Direncanakan
Storage	Cloudflare R2 / Supabase Storage / S3	Direncanakan
Realtime chat	Supabase Realtime / Pusher / Socket.io (awal: polling 5 detik)	Direncanakan
Editor konten	TipTap + KaTeX	Direncanakan
Import soal	SheetJS (xlsx)	Direncanakan

Untuk skala project kampus, kombinasi Supabase (Auth + Postgres + Storage + Realtime) dengan Next.js adalah opsi paling praktis.

Memulai
Prasyarat
Node.js 20+
npm / pnpm / yarn
PostgreSQL (lokal atau layanan cloud)
Instalasi
bash
git clone <url-repository>
cd <nama-project>
npm install
cp .env.example .env
npx prisma migrate dev
npm run dev

Aplikasi berjalan di http://localhost:3000.

Script
Perintah	Fungsi
npm run dev	Menjalankan mode pengembangan
npm run build	Build produksi
npm run start	Menjalankan hasil build
npm run lint	Pengecekan lint
Konfigurasi Environment
env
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

Jangan pernah meng-commit file .env.

Arsitektur

Satu project Next.js melayani tiga hal sekaligus: halaman peserta, dashboard admin, dan API. Semua aturan akses dicek di backend, bukan di frontend.

Peserta / Admin (browser)
        │
   Next.js (App Router)
   ├── Halaman & komponen UI
   ├── Route Handler / Server Action (API)
   │     ├── Auth & middleware role
   │     ├── Rate limit
   │     └── Logika akses & penilaian
        │
   ┌────┴─────────┬──────────────┐
PostgreSQL     Storage        Redis
(Prisma)   (bukti bayar, PDF)  (rate limit)
Alur Pembayaran

Tahap awal memakai transfer manual (QRIS statis / rekening) dengan verifikasi admin. Tabel orders dirancang agar payment gateway (mis. Midtrans) bisa ditambahkan nanti tanpa mengubah struktur.

Peserta memilih paket, sistem membuat order/invoice berstatus PENDING.
Peserta mengunggah bukti bayar, status menjadi WAITING_VERIFICATION, dan pesan otomatis masuk ke chat admin.
Chat dipakai untuk klarifikasi (bukti kurang jelas, nominal salah).
Admin menekan Approve, lalu sistem membuat langganan dengan masa aktif sesuai paket.

Tips: tambahkan kode unik pada nominal (mis. Rp50.000 menjadi Rp50.127) untuk memudahkan pencocokan mutasi.

Desain Database
Tabel	Fungsi	Kolom utama
users	Akun	email, role (ADMIN/PARTICIPANT), is_banned
plans, plan_items	Paket premium dan cakupannya	price, duration_days
orders	Invoice	invoice_no, unique_code, method, status, proof_url, gateway_ref
subscriptions	Hak akses premium	starts_at, ends_at, status
modules, module_chapters	Materi	free_chapter_limit, content, pdf_url, video_url
tryouts	Paket soal	duration_minutes, free_attempt_limit, free_question_limit
questions, question_options	Soal dan opsi	type, is_correct, score (untuk soal berbobot)
tryout_attempts, attempt_answers	Pengerjaan	score, status, answer
conversations, messages	Chat	order_id, attachment_url, read_at
audit_logs	Jejak aksi admin	actor_id, action, target, meta

Status order: PENDING, WAITING_VERIFICATION, PAID, REJECTED, EXPIRED.

Aturan Akses Konten
canAccessChapter(user, chapter):
  bab ≤ free_chapter_limit                → boleh
  subscription aktif mencakup modul ini   → boleh
  selain itu                              → halaman "Upgrade ke Premium"

canStartTryout(user, tryout):
  jumlah attempt < free_attempt_limit     → boleh
  subscription aktif                      → boleh
  selain itu                              → arahkan ke billing
Import Soal

Admin mengunduh template Excel/CSV, mengisinya, lalu mengunggah. Sistem menampilkan preview dan validasi (kunci kosong, opsi kurang, dll.) sebelum menyimpan.

no	section	soal	A–E	kunci	skor_A..E (opsional)	pembahasan	gambar_url
Panduan Desain UI

Warna biru dan aksen dipakai konsisten di seluruh halaman (dashboard dan autentikasi).

Peran	Warna
Biru utama (gradasi sidebar)	#0c4f82 → #072c4d → #04182b
Aksen / CTA	#f25c22 (oranye)

Ciri layout: sidebar melengkung (rounded-tr-[44px]), topbar putih, dan card "Upgrade to Pro" di sidebar.

Keamanan
Rate limit pada endpoint login/callback, submit jawaban, kirim chat, dan upload
Pengecekan role di setiap route admin dan pengecekan is_banned
Validasi tipe dan ukuran file upload
Pencatatan aksi admin ke audit_logs
Cloudflare Turnstile di halaman login (opsional)
Roadmap & Progres

Terakhir diperbarui: 29 November 2026. Posisi saat ini: UI dasar dan autentikasi selesai, berikutnya halaman Modul Materi (/dashboard/modules).

✅ Selesai
[x] Inisialisasi Next.js + TypeScript
[x] Autentikasi dasar (login, register, forgot/reset password, onboarding, ganti password)
[x] Layout dashboard: sidebar melengkung dan topbar putih
[x] Palet biru konsisten di semua halaman
[x] Card "Upgrade to Pro" dengan 3 benefit
[x] Sapaan "Welcome, {nama}" di topbar
[x] Menu "Pengaturan" (profil dan keamanan)
[x] Halaman 404 dan error
🚧 Sedang / berikutnya
[ ] Halaman daftar modul /dashboard/modules
[ ] Halaman baca modul
[ ] Responsif mobile untuk sidebar dan topbar
📋 Backlog

Fondasi

[ ] PostgreSQL + Prisma, skema, dan migrasi
[ ] Google OAuth
[ ] Middleware role dan cek is_banned
[ ] Rate limit (Upstash)
[ ] Storage file
[ ] Cloudflare Turnstile (opsional)

Modul (admin)

[ ] CRUD modul dan bab (TipTap + KaTeX)
[ ] Upload PDF dan embed YouTube
[ ] Drag-and-drop urutan, free_chapter_limit, draft/publish

Tryout & soal (admin)

[ ] CRUD tryout, soal, dan opsi
[ ] Template, import, preview, dan validasi Excel/CSV
[ ] Drag-and-drop urutan soal, bank soal (opsional)

Peserta

[ ] Dashboard dengan label gratis/premium
[ ] canAccessChapter dan canStartTryout
[ ] Pengerjaan tryout (timer, auto-submit) dan penilaian otomatis
[ ] Hasil, pembahasan, profil, dan riwayat

Billing

[ ] CRUD paket harga
[ ] Order/invoice dengan kode unik dan upload bukti bayar
[ ] Verifikasi admin dan pembuatan subscription otomatis
[ ] Order kedaluwarsa, lalu integrasi payment gateway

Chat & admin

[ ] Chat peserta, inbox admin, pesan otomatis bukti bayar, realtime
[ ] Statistik, kelola user, audit log

Finishing

[ ] Pengujian alur utama
[ ] Deploy dan seed data contoh
Kontribusi
Fork repository ini
Buat branch fitur: git checkout -b feat/nama-fitur
Commit perubahan: git commit -m "feat: deskripsi singkat"
Push dan buka Pull Request
Lisensi

Tentukan lisensi project (mis. MIT) lalu tambahkan file LICENSE.

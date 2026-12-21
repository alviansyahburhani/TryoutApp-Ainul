# Rencana Implementasi Terpadu — ABDI Institute

Dokumen ini menjadi panduan kerja utama (*master blueprint*) agar seluruh pengembangan berjalan berurutan, tidak ada detail yang terlewat, dan **0% membocorkan konten berbayar maupun laporan keuangan**.

---

## Ringkasan 3 Pilar Pekerjaan

1. **Pilar 1 — Kemandirian Storage di Disk 30 GB VPS & Kebersihan File Inbox**
   Melepas ketergantungan dari kuota 1 GB / *auto-pause* Supabase Storage ke **Docker Volume** persisten di VPS Singapura Anda sendiri (membuat pemuatan PDF Modul jauh lebih cepat), serta memperbaiki tombol **Hapus Inbox** agar file fisik gambar lampiran ikut terhapus dari disk.
2. **Pilar 2 — Kontrol Manual Paket `MOST POPULAR` Bertema Emas + Pita**
   Mengganti logika populer otomatis menjadi **tombol pilihan manual oleh Admin** di menu Kelola Paket, serta mengubah tampilan kartu populer dari putih menjadi **Emas Premium** dengan pita **`MOST POPULAR`**.
3. **Pilar 3 — Fitur Paket Tryout Gratis Bersyarat (Anti-Bocor 2 Kunci Server)**
   Menyediakan jalur akuisisi peserta gratis dengan syarat khusus dari Admin yang **hanya membuka Tryout yang ditunjuk** tanpa membuka Modul PDF Eksklusif, tanpa membuka Tryout VIP lain, tanpa mencemari KPI omzet/invoice, dan otomatis nonaktif bagi akun yang sudah berstatus **Member Pro**.

---

## Arsitektur Alur & Pengaman 2 Kunci

```mermaid
flowchart TD
    Visitor["Pengunjung di Landing Page (/#paket)"] -->|"Klik Klaim Akses Gratis (Rp 0)"| Auth["Daftar / Login (/register -> /dashboard/billing/paket)"]
    Auth --> CheckPro{"Apakah User Sudah Member Pro?"}
    CheckPro -->|"Ya (isPremium = true)"| ProBlocked["Tombol Nonaktif: Sudah Termasuk di Paket Pro Anda"]
    CheckPro -->|"Belum (Reguler)"| ModalSyarat["Modal Syarat Admin + Upload 1 Bukti Screenshot (Kompres Otomatis WebP)"]
    ModalSyarat -->|"Tanpa Rekening & Tanpa Kode Unik"| Waiting["Order Rp 0 (WAITING_VERIFICATION) + Kartu KLAIM GRATIS di Inbox Chat Admin"]
    Waiting -->|"Admin Klik Setujui"| SubFree["Subscription Aktif (coversAll = false + PlanItem Tryout Tertentu)"]

    SubFree --> GateCheck{"Pengecekan Pintu Server (auth-guard.ts)"}
    GateCheck -->|"Cek Modul PDF / Tryout VIP Lain"| Denied["isPremium = false -> TETAP TERKUNCI (403) & Banner Upgrade Pro Tetap Muncul"]
    GateCheck -->|"Cek Tryout yang Terdaftar di PlanItem"| Allowed["unlockedTryoutIds Cocok -> 110 Soal + Timer CAT + Pembahasan TERBUKA"]
```

> [!IMPORTANT]
> **Prinsip Utama Penjaga Proyek:** Status `user.isPremium` dikunci **100% hanya untuk pembeli Paket Berbayar (`coversAll: true`)** dan `ADMIN`. Klaim Paket Gratis Bersyarat (`coversAll: false`) **tidak pernah** mengubah `isPremium` menjadi `true`, melainkan hanya mengisi daftar `user.unlockedTryoutIds`.

---

## Rincian Pekerjaan Per Fase & File

### Fase 1: Migrasi Storage ke Disk 30 GB VPS & Perbaikan Hapus File Inbox

#### 1.1 Penyimpanan Lokal Persisten di Luar `public/`
* **File:** [storage.ts](file:///d:/SEMESTER%206/tryout-app/src/lib/storage.ts), [Dockerfile](file:///d:/SEMESTER%206/tryout-app/Dockerfile)
* Menambahkan dukungan direktori persisten `STORAGE_LOCAL_DIR` (default produksi `/app/storage_uploads` yang di-*mount* ke **Docker Volume** di Dokploy agar aman saat `git push` / *redeploy*).
* Struktur subfolder tetap terisolasi:
  * `banners/` -> gambar banner hero, cover modul/tryout, galeri, & QRIS.
  * `proofs/` -> foto bukti transfer & foto bukti syarat klaim gratis.
  * `modules/` -> berkas PDF materi (**100% privat**, tidak dapat diakses via URL statis publik).

#### 1.2 Endpoint Penyaji File & HTTP Byte-Range PDF Lokal
* **File Baru:** `src/app/uploads/[folder]/[filename]/route.ts` *(atau handler terverifikasi)*
  * Melayani `banners` secara publik dengan header `Cache-Control` optimal + `Content-Security-Policy` sandbox anti-XSS.
  * Melayani `proofs` hanya untuk pengguna yang sudah login (pemilik bukti atau `ADMIN`).
  * Menolak (`403`) akses langsung ke folder `modules` agar PDF tidak pernah bisa diunduh lewat URL `/uploads/modules/...`.
* **File:** [route.ts](file:///d:/SEMESTER%206/tryout-app/src/app/api/modules/chapters/%5BchapterId%5D/pdf/route.ts)
  * Menambahkan dukungan penuh **HTTP `Range: bytes=start-end` (`206 Partial Content`)** menggunakan `fs.open` / `read` per *chunk* pada file PDF lokal di VPS, sehingga optimasi *streaming* 64 KB di [protected-pdf-viewer.tsx](file:///d:/SEMESTER%206/tryout-app/src/components/modules/protected-pdf-viewer.tsx) membuka halaman pertama PDF dalam `< 1 detik` langsung dari Singapura.

#### 1.3 Perbaikan Tombol Hapus Inbox Chat Agar Menghapus File Fisik
* **File:** [chat-actions.ts](file:///d:/SEMESTER%206/tryout-app/src/app/actions/chat-actions.ts#L265-L293)
* Sebelum `prisma.conversation.delete(...)` pada `deleteAdminChatInboxAction`:
  1. Ambil semua `attachmentUrl` milik pesan-pesan di percakapan tersebut.
  2. Cek `proofUrl` yang masih tercatat pada tabel `orders` milik peserta tersebut (agar bukti pembayaran invoice resmi tidak ikut terhapus).
  3. Panggil `deleteFilesFromStorage(...)` untuk seluruh file lampiran chat sisanya sehingga disk VPS benar-benar bersih dari sampah gambar chat/syarat.

#### 1.4 Migrasi File Lama dari Supabase Storage ke Disk VPS
* Menjalankan perintah migrasi satu kali di VPS untuk mengunduh seluruh file PDF modul, banner, cover, & bukti aktif yang masih berawalan `https://ogmnxetftuzfbzfhbbhf.supabase.co/...` ke volume `/app/storage_uploads` di VPS, lalu memperbarui kolom URL di PostgreSQL ke path lokal `/uploads/...` sebelum melepas `SUPABASE_SERVICE_ROLE_KEY` di Dokploy.

---

### Fase 2: Tombol Admin `Most Popular` & Kartu Emas Berpita

#### 2.1 Penambahan Kolom pada Skema Prisma `Plan`
* **File:** [schema.prisma](file:///d:/SEMESTER%206/tryout-app/prisma/schema.prisma#L172-L189)
* Menambahkan 2 kolom *backward-compatible* pada model `Plan`:
  * `isPopular Boolean @default(false)` — penanda paket pilihan Admin untuk disorot sebagai *Most Popular*.
  * `requirementsText String? @db.Text` — daftar syarat khusus dari Admin untuk paket gratis bersyarat (`price = 0` & `coversAll = false`).

#### 2.2 Tombol Pemilihan Paket Populer di Dashboard Admin
* **File:** [billing-admin-actions.ts](file:///d:/SEMESTER%206/tryout-app/src/app/actions/billing-admin-actions.ts), [sub-kelola-paket.tsx](file:///d:/SEMESTER%206/tryout-app/src/components/billing/sub-kelola-paket.tsx), [admin-billing-shell.tsx](file:///d:/SEMESTER%206/tryout-app/src/components/billing/admin-billing-shell.tsx), [billing-types.ts](file:///d:/SEMESTER%206/tryout-app/src/components/billing/billing-types.ts), [billing-server-data.ts](file:///d:/SEMESTER%206/tryout-app/src/lib/billing-server-data.ts)
* Menambahkan `togglePopularPlanAction(planId)`:
  * Dalam 1 transaksi database: jika diaktifkan pada paket X, otomatis menyetel `isPopular: false` pada seluruh paket lain dan `isPopular: true` hanya pada paket X (Admin juga bisa mematikannya jika tidak ingin ada paket yang ditandai populer).
* Pada tabel/kartu daftar paket di [sub-kelola-paket.tsx](file:///d:/SEMESTER%206/tryout-app/src/components/billing/sub-kelola-paket.tsx), setiap paket memiliki tombol langsung **`Jadikan Populer` / `★ Most Popular`**.

#### 2.3 Desain Kartu Emas & Pita `MOST POPULAR` di Landing Page & Pilihan Paket
* **File:** [landing-pricing-section.tsx](file:///d:/SEMESTER%206/tryout-app/src/components/landing/landing-pricing-section.tsx), [page.tsx](file:///d:/SEMESTER%206/tryout-app/src/app/page.tsx), [user-sub-pilihan-paket.tsx](file:///d:/SEMESTER%206/tryout-app/src/components/billing/user/user-sub-pilihan-paket.tsx)
* Menghapus perhitungan `popularityCount` otomatis; kartu unggulan murni mengikuti `plan.isPopular === true` yang dipilih Admin (dan otomatis diposisikan di tengah jika ada `>= 3` paket di Landing Page).
* Mengubah tampilan kartu `isPopular`:
  * Latar kartu: **Gradien Emas Mewah** (`bg-[linear-gradient(145deg,#FFF6D6_0%,#F3D77D_45%,#D7AE46_100%)]`) dengan border emas hangat dan bayangan lembut.
  * Teks harga, judul, & daftar manfaat memakai warna biru gelap kontras tajam (`#04182b` / `#072c4d`) agar sangat nyaman dibaca.
  * Memasang **Pita (*Ribbon*)** menonjol di sudut/puncak kartu bertuliskan **`MOST POPULAR`**.

---

### Fase 3: Sistem 2 Kunci Anti-Bocor & Form Admin Paket Gratis Bersyarat

#### 3.1 Pemisahan Hak Akses di `requireAuthUser()`
* **File:** [auth-guard.ts](file:///d:/SEMESTER%206/tryout-app/src/lib/auth-guard.ts)
* Mengambil seluruh `subscriptions` aktif (`status: "ACTIVE", endsAt: { gt: now }`) beserta `plan.coversAll` dan `plan.items` (`tryoutId`):
  * `isPremium`: bernilai `true` **HANYA** jika `user.role === "ADMIN"` atau terdapat langganan aktif dengan `coversAll === true` *(atau langganan lama yang `plan`-nya null namun berasal dari transaksi berbayar)*.
  * `unlockedTryoutIds`: array `string[]` berisi seluruh `tryoutId` dari `PlanItem` pada langganan aktif yang `coversAll === false`, lengkap dengan tanggal berakhirnya (`freeTryoutAccessMap`) untuk ditampilkan pada badge kartu tryout.

#### 3.2 Penjagaan 3 Pintu Server Tryout (Tanpa Membuka Pintu Modul PDF)
* **File:** [page.tsx](file:///d:/SEMESTER%206/tryout-app/src/app/dashboard/tryouts/%5Bslug%5D/page.tsx), [tryout-actions.ts](file:///d:/SEMESTER%206/tryout-app/src/app/actions/tryout-actions.ts#L709-L980)
* Mengubah pengecekan akses soal penuh pada Tryout menjadi:
  `const hasFullTryoutAccess = user.isPremium || user.unlockedTryoutIds.includes(tryout.id);`
  di 3 titik server sekaligus:
  1. Pengiriman daftar soal di `TryoutDetailPage` (soal `> freeQuestionLimit` hanya dikirim jika `hasFullTryoutAccess === true`).
  2. Pembuatan sesi ujian di `startTryoutAttemptAction`.
  3. Penilaian ujian di `submitTryoutAttemptAction`.
* **Pintu Modul PDF** ([page.tsx](file:///d:/SEMESTER%206/tryout-app/src/app/dashboard/modules/%5Bslug%5D/page.tsx) & [route.ts](file:///d:/SEMESTER%206/tryout-app/src/app/api/modules/chapters/%5BchapterId%5D/pdf/route.ts)) **sama sekali tidak diubah** (tetap hanya memeriksa `isPremium`), sehingga 100% tertutup bagi pemegang tiket gratis.

#### 3.3 Form Pembuatan Paket Gratis Bersyarat di Admin
* **File:** [sub-kelola-paket.tsx](file:///d:/SEMESTER%206/tryout-app/src/components/billing/sub-kelola-paket.tsx), [billing-admin-actions.ts](file:///d:/SEMESTER%206/tryout-app/src/app/actions/billing-admin-actions.ts)
* Di modal Tambah/Edit Paket Admin, tambahkan pilihan jenis cakupan paket:
  1. **Paket Pro Penuh (Buka Semua Modul & Tryout)** -> `coversAll = true`, harga `> 0`.
  2. **Paket Tryout Gratis Bersyarat (`Rp 0`)** -> `coversAll = false`, harga otomatis `0`, menampilkan:
     * **Checklist Pilihan Paket Tryout** (disimpan ke tabel `PlanItem` untuk `planId` tersebut).
     * **Kolom Persyaratan Klaim (`requirementsText`)** (misal baris-baris syarat yang wajib dipenuhi peserta sebelum unggah bukti).
     * **Durasi Aktif Akses** (misal `3` atau `7` hari sejak disetujui Admin).

---

### Fase 4: Alur Klaim Peserta, Kartu Tryout, Perilaku Member Pro, & Proteksi KPI

#### 4.1 Landing Page (`/#paket`) & Pengarahan Setelah Login/Daftar
* **File:** [landing-pricing-section.tsx](file:///d:/SEMESTER%206/tryout-app/src/components/landing/landing-pricing-section.tsx), [register/page.tsx](file:///d:/SEMESTER%206/tryout-app/src/app/register/page.tsx), [auth-actions.ts](file:///d:/SEMESTER%206/tryout-app/src/app/actions/auth-actions.ts)
* Untuk kartu dengan `price === 0 && !coversAll`:
  * Menampilkan harga **`Rp 0`** + badge **`Gratis Bersyarat`**.
  * Menampilkan poin jujur: masa aktif, jumlah Paket Simulasi CAT yang dibuka, dan keterangan *"Wajib memenuhi syarat pendaftaran Admin"*.
  * Tombol tertulis **`Klaim Akses Gratis`** mengarah ke `/register?callbackUrl=/dashboard/billing/paket` (atau `/login?callbackUrl=/dashboard/billing/paket`).

#### 4.2 Klaim Syarat & Kompresi Bukti Otomatis di `/dashboard/billing/paket`
* **File:** [user-sub-pilihan-paket.tsx](file:///d:/SEMESTER%206/tryout-app/src/components/billing/user/user-sub-pilihan-paket.tsx), [billing-user-actions.ts](file:///d:/SEMESTER%206/tryout-app/src/app/actions/billing-user-actions.ts)
* **Perilaku terhadap `Member Pro` (`isPremium === true`):**
  * Tombol pada kartu Paket Gratis Bersyarat otomatis *disabled* dengan label **`Sudah Termasuk di Paket Pro Anda`**.
* **Perilaku terhadap Peserta Reguler (`isPremium === false`):**
  * Klik **`Klaim dengan Syarat`** membuka **Modal Syarat Gratis**: menampilkan `requirementsText` dari Admin, *input* unggah 1 gambar bukti (dikompresi otomatis via `<canvas>` di browser menjadi WebP `< 250 KB` sebelum diunggah ke `/api/upload`), dan catatan singkat peserta.
  * Server Action `claimFreeConditionalPlanAction`:
    * Memastikan peserta belum menjadi `Member Pro`, belum pernah memiliki klaim aktif/menunggu untuk paket gratis tersebut, lalu membuat `Order` (`baseAmount: 0`, `uniqueCode: 0`, `totalAmount: 0`, `paymentMethodId: null`, `status: "WAITING_VERIFICATION"`, `proofUrl`) + mengirim pesan otomatis bertipe bukti syarat ke **Inbox Chat Admin**.
* **Kebebasan Upgrade ke Pro:**
  * Di `checkoutParticipantOrderAction` ([billing-user-actions.ts](file:///d:/SEMESTER%206/tryout-app/src/app/actions/billing-user-actions.ts)), pengecekan pesanan menggantung hanya memblokir jika peserta masih punya pesanan **sama jenisnya**; peserta yang sudah memegang *Akses Gratis Aktif* tetap bebas *checkout* **Paket Pro Berbayar** kapan saja!

#### 4.3 Tampilan Langsung pada Katalog Tryout & Ruang CAT
* **File:** [tryouts-catalog.tsx](file:///d:/SEMESTER%206/tryout-app/src/components/tryouts/tryouts-catalog.tsx), [tryout-cards-section.tsx](file:///d:/SEMESTER%206/tryout-app/src/components/dashboard/tryout-cards-section.tsx), [cat-exam-room.tsx](file:///d:/SEMESTER%206/tryout-app/src/components/tryouts/cat-exam-room.tsx)
* Pada Tryout yang terhubung ke Paket Gratis Bersyarat aktif:
  * **Belum Klaim:** Badge **`Tersedia Jalur Gratis`** di kartu tryout; di layar pengunci soal ruang CAT tampil 2 tombol: **`Upgrade ke Paket Pro`** dan **`Klaim Tryout Ini Gratis (Penuhi Syarat)`** (mengarah ke `/dashboard/billing/paket?claim=<planId>`).
  * **Menunggu Verifikasi Admin:** Info status kuning *"Bukti syarat gratis sedang diverifikasi Admin"* + opsi *Upgrade Pro* jika ingin akses instan semua materi.
  * **Sudah Di-ACC Admin:** Badge hijau **`Akses Gratis Aktif (s/d ...)`**, seluruh soal & pembahasan tryout tersebut terbuka penuh.

#### 4.4 Verifikasi Admin & Kemurnian Laporan Pendapatan (KPI)
* **File:** [sub-verifikasi-orders.tsx](file:///d:/SEMESTER%206/tryout-app/src/components/billing/sub-verifikasi-orders.tsx), [chat-order-cards.tsx](file:///d:/SEMESTER%206/tryout-app/src/components/chat/chat-order-cards.tsx), [billing-server-data.ts](file:///d:/SEMESTER%206/tryout-app/src/lib/billing-server-data.ts), [admin-dashboard-data.ts](file:///d:/SEMESTER%206/tryout-app/src/lib/admin-dashboard-data.ts)
* Menampilkan badge pembeda jelas pada kartu verifikasi Admin & kartu chat: **`KLAIM GRATIS (SYARAT)`** untuk `totalAmount === 0` vs **`PEMBAYARAN PRO`** untuk `totalAmount > 0`.
* Menambahkan syarat `totalAmount: { gt: 0 }` pada perhitungan `paidOrders` / `totalRevenuePaid` / `paidOrdersCount` sehingga klaim gratis yang disetujui Admin **tidak menambah angka Invoice Lunas maupun Pendapatan Bulanan**.

---

### Fase 5: Verifikasi Akhir & Deployment Produksi

1. Pemeriksaan penuh `npx prisma generate`, `npx tsc --noEmit`, `npx eslint`, dan `npm run build` (`standalone`).
2. Pemasangan *Volume Mount* `/app/storage_uploads` di tab **Volumes** Dokploy (`tryout-web`) + migrasi file lama dari Supabase Storage ke VPS.
3. `git push origin main` -> otomatis menjalankan `prisma db push` dan mempublikasikan seluruh pembaruan ke `https://abdi-institute.com`.

> [!TIP]
> Seluruh 5 fase di atas dapat kita kerjakan bertahap satu per satu (mulai dari **Fase 1** sampai **Fase 5**) sambil diuji tiap fasenya agar website produksi `https://abdi-institute.com` tetap stabil setiap saat.

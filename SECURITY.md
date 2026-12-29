# Security Policy & Proprietary License — ABDI Institute

Dokumen ini menetapkan **Kebijakan Keamanan (*Security Policy*)**, **Batas Ruang Lingkup Audit**, serta **Ketentuan Lisensi & Hak Kekayaan Intelektual (*Proprietary License*)** untuk platform **ABDI Institute** (`tryout-app`).

---

## 1. Lisensi & Hak Kekayaan Intelektual (Proprietary / All Rights Reserved)

**Copyright © ABDI Institute. Seluruh Hak Cipta Dilindungi Undang-Undang (*All Rights Reserved*).**  
**Developed by [Alviansyah](https://alviansyah.web.id)**

Perangkat lunak ini **bukan merupakan perangkat lunak sumber terbuka (*not open-source*)**. Seluruh kode sumber, arsitektur sistem, desain antarmuka, skema basis data, berkas modul pembelajaran PDF, bank soal simulasi CAT, kunci jawaban, serta pembahasan di dalam repositori dan layanan ini merupakan hak milik eksklusif **ABDI Institute**.

Tanpa izin tertulis resmi dari pemilik yang sah, pihak mana pun **dilarang keras** untuk:
1. Menyalin, menggandakan, memodifikasi, atau mendistribusikan ulang sebagian maupun seluruh kode sumber.
2. Mempublikasikan, memperjualbelikan, atau mengomersialkan ulang aplikasi, modul PDF, maupun paket soal CAT dalam bentuk apa pun.
3. Melakukan rekayasa balik (*reverse engineering*), *scraping* otomatis, atau ekstraksi massal terhadap materi pembelajaran dan data peserta.

---

## 2. Versi yang Didukung (*Supported Versions*)

Pembaruan keamanan diterapkan secara berkelanjutan pada cabang produksi utama (*main branch*) yang berjalan di infrastruktur kontainer produksi resmi ABDI Institute:

| Versi / Cabang | Status Dukungan Keamanan |
| --- | --- |
| `main` (Production Release) | Didukung Penuh |
| Cabang pengembangan lama / *commit* terdahulu | Tidak Didukung |

---

## 3. Prinsip & Garis Pertahanan Keamanan (*Stated Security Properties*)

Platform ini menerapkan kontrol keamanan sisi server (*server-enforced controls*) sebagai berikut:

- **Pemisahan Hak Akses 2 Kunci (`isPremium` vs `unlockedTryoutIds`)**: Status `isPremium` hanya diberikan kepada `ADMIN` dan pemilik langganan Paket Pro aktif (`planCoversAll = true`). Klaim Paket Tryout Gratis Bersyarat (`coversAll = false`) hanya membuka ID tryout spesifik pada `unlockedTryoutIds` hingga `endsAt` dan tidak pernah membuka akses ke Modul Materi PDF maupun Tryout VIP lainnya.
- **Pemotongan Konten Terkunci di Server (*Server-Side Content Stripping*)**: URL dokumen PDF bab terkunci, isi teks soal terkunci, pilihan jawaban, kunci jawaban, dan pembahasan yang belum berhak diakses dipotong langsung di server sebelum dikirim ke peramban klien.
- **Isolasi & Kepemilikan Berkas Bukti (`/uploads/proofs/`)**: Berkas bukti pembayaran, screenshot syarat klaim gratis, dan lampiran percakapan diberi tanda kepemilikan kriptografis (`HMAC-SHA256`), disimpan pada penyimpanan privat dengan header `Cache-Control: private, no-store, max-age=0`, serta hanya dapat diakses oleh pemilik akun aktif yang bersangkutan atau `ADMIN`.
- **Pengikatan Bukti Eksplisit per Pesanan (`orderId`)**: Pengunggahan bukti pembayaran dan bukti syarat terikat langsung ke `orderId` milik peserta menggunakan penguncian transaksi basis data (`SELECT ... FOR UPDATE`), terpisah penuh dari pengiriman gambar percakapan biasa di ruang Chat.
- **Proteksi Sesi & Akun**: Pembatasan laju permintaan (*rate limiting*), penguncian akun sementara setelah 5 kali gagal masuk (*brute-force lockout*), validasi tanda tangan biner berkas (*magic-byte verification*), serta pencabutan sesi lintas perangkat melalui `tokenVersion` dan status `isBanned`.

---

## 4. Ruang Lingkup Pelaporan Keamanan (*Scope*)

### Termasuk Ruang Lingkup (*In Scope*)
- Eskalasi hak akses lintas peran (`PARTICIPANT` menjadi `ADMIN`, atau akun gratis/klaim bersyarat mengakses Modul PDF berbayar dan Tryout VIP di luar haknya).
- Kebocoran data lintas pengguna (*IDOR*), termasuk pembacaan atau perubahan bukti pembayaran, screenshot syarat, pesanan, atau percakapan milik peserta lain.
- Manipulasi logika penagihan, pencemaran laporan pendapatan (KPI) oleh transaksi `Rp 0`, manipulasi batas waktu (*timer*) ujian CAT, atau kebocoran kunci jawaban di sisi server.
- Kerentanan injeksi (SQL/Query Injection, Stored XSS, SSRF, Path Traversal, atau eksekusi kode jarak jauh).

### Di Luar Ruang Lingkup (*Out of Scope / Not Actionable*)
- Pengambilan foto/video layar fisik menggunakan kamera eksternal terhadap pembaca PDF berbasis `<canvas>`.
- Pengujian beban (*Denial of Service* / *flooding* / *automated spamming*) terhadap server produksi aktif.
- Skenario yang mengasumsikan penyerang telah lebih dulu menguasai kredensial akun `ADMIN` yang sah atau akses `root`/SSH pada server VPS.
- Rekaman atau temuan otomatis tanpa bukti jalur eksekusi nyata yang melintasi batas kepercayaan (*trust boundary*).

---

## 5. Pelaporan Celah Keamanan Secara Bertanggung Jawab (*Responsible Disclosure*)

Apabila Anda menemukan indikasi celah keamanan pada sistem ABDI Institute:

1. **Jangan mempublikasikan celah tersebut secara terbuka** dan jangan mengeksploitasi data milik peserta nyata.
2. Segera laporkan temuan secara privat kepada tim pengembang atau pengelola resmi **ABDI Institute** (atau melalui kontak pengembang resmi di **https://alviansyah.web.id**) dengan menyertakan:
   - Deskripsi komponen atau *endpoint* yang terdampak.
   - Langkah reproduksi yang aman dan terbatas (*minimal proof of concept*).
   - Dampak keamanan terhadap data peserta, materi berbayar, atau integritas sistem.
3. Berikan waktu yang wajar bagi tim pengembang untuk memverifikasi dan menerapkan perbaikan sebelum mendiskusikan temuan apa pun.

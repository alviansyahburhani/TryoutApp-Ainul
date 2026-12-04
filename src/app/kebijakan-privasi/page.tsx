import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Kebijakan Privasi | ABDI Institute",
  description:
    "Penjelasan pengelolaan dan perlindungan data pribadi peserta di platform pembelajaran ABDI Institute.",
};

const PRIVACY_SECTIONS = [
  {
    title: "1. Data yang Kami Kumpulkan",
    body: "Saat Anda mendaftar dan melengkapi profil peserta, kami mengumpulkan informasi dasar berupa nama lengkap, alamat email, nomor WhatsApp, jenis kelamin, domisili, serta asal instansi/sekolah. Kami juga mencatat riwayat pengerjaan tryout, progres baca modul, transaksi pembayaran, dan pesan konsultasi Anda dengan Admin/Mentor.",
  },
  {
    title: "2. Tujuan Penggunaan Data",
    body: "Data tersebut digunakan secara eksklusif untuk mengoperasikan akun pembelajaran, menampilkan analisis skor serta progres belajar pribadi Anda, memverifikasi pembayaran Paket Pro, menerbitkan Invoice serta ID Card Member resmi, dan memberikan layanan bantuan peserta.",
  },
  {
    title: "3. Perlindungan & Keamanan Data",
    body: "Kata sandi akun disimpan menggunakan hashing kriptografi (scrypt), token pemulihan di-hash dengan SHA-256 dan berbatas waktu 15 menit, serta seluruh sesi autentikasi dilindungi mekanisme validasi token server agar akun Anda tetap aman. Bukti pembayaran dan dokumen pembelajaran disimpan pada penyimpanan terlindungi.",
  },
  {
    title: "4. Kerahasiaan Informasi Peserta",
    body: "ABDI Institute tidak menjual, menyewakan, atau membagikan data pribadi peserta kepada pihak ketiga untuk kepentingan pemasaran di luar operasional platform pembelajaran.",
  },
  {
    title: "5. Kontrol Akun & Bantuan",
    body: "Anda dapat memperbarui data diri, mengubah kata sandi, atau keluar dari seluruh perangkat aktif kapan saja melalui menu Pengaturan Profil di dalam Dashboard. Apabila membutuhkan bantuan lebih lanjut terkait data akun, silakan hubungi Admin melalui fitur Chat Konsultasi.",
  },
];

export default function KebijakanPrivasiPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <header className="bg-[linear-gradient(135deg,#04182b_0%,#072c4d_58%,#0c4f82_100%)] text-white">
        <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-white/20"
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m12.5 5-5 5 5 5" />
            </svg>
            <span>Kembali ke Beranda</span>
          </Link>

          <p className="mt-6 text-[11px] font-extrabold tracking-[0.22em] text-[#F3D77D] uppercase">
            Perlindungan Data Peserta
          </p>
          <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-4xl">
            Kebijakan Privasi
          </h1>
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-sky-100/85 sm:text-sm">
            Komitmen ABDI Institute dalam menjaga privasi, kerahasiaan, dan
            keamanan data pribadi seluruh peserta.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="space-y-6 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-9">
          {PRIVACY_SECTIONS.map((sec) => (
            <section key={sec.title} className="space-y-1.5">
              <h2 className="text-base font-extrabold text-[#072c4d] sm:text-lg">
                {sec.title}
              </h2>
              <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                {sec.body}
              </p>
            </section>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs">
            <Link
              href="/ketentuan-layanan"
              className="font-bold text-[#0c4f82] underline-offset-2 hover:underline"
            >
              Baca Ketentuan Layanan &rarr;
            </Link>
            <Link
              href="/register"
              className="inline-flex h-10 items-center rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-5 font-extrabold text-[#04182b] shadow-xs transition hover:brightness-105"
            >
              Daftar Peserta Gratis
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

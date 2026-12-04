import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Ketentuan Layanan | ABDI Institute",
  description:
    "Syarat dan ketentuan penggunaan platform pembelajaran, modul PDF, simulasi ujian CAT, dan paket berlangganan ABDI Institute.",
};

const TERMS_SECTIONS = [
  {
    title: "1. Pendaftaran & Keamanan Akun",
    body: "Setiap peserta wajib menggunakan identitas dan alamat email yang valid saat mendaftar. Keamanan kata sandi serta kerahasiaan akses akun merupakan tanggung jawab masing-masing pengguna. Satu akun diperuntukkan bagi satu peserta dan tidak diperkenankan untuk diperjualbelikan atau dipindahtangankan.",
  },
  {
    title: "2. Hak Akses Gratis & Paket Pro",
    body: "Peserta dengan akun gratis berhak mengakses bab pembuka modul materi serta batas soal percobaan pada simulasi CAT. Akses penuh ke seluruh bab modul PDF, bank soal lengkap, kartu tanda member resmi, dan konsultasi mentor diberikan setelah pembayaran Paket Pro diverifikasi oleh Admin.",
  },
  {
    title: "3. Pembayaran & Verifikasi Pesanan",
    body: "Pembayaran dilakukan sesuai nominal tagihan beserta kode unik melalui metode rekening bank atau QRIS resmi yang tertera pada halaman Billing. Pesanan yang telah melewati batas waktu pembayaran 24 jam akan kedaluwarsa secara otomatis. Paket Pro yang sudah diaktifkan berlaku sesuai durasi hari paket yang dipilih.",
  },
  {
    title: "4. Hak Kekayaan Intelektual Materi",
    body: "Seluruh modul PDF, soal latihan, kunci pembahasan, dan perangkat evaluasi di dalam platform ABDI Institute dilindungi hak cipta. Peserta dilarang keras menggandakan, menyebarluaskan, atau mempublikasikan ulang dokumen maupun soal ujian untuk tujuan komersial tanpa izin tertulis.",
  },
  {
    title: "5. Etika Penggunaan & Sanksi",
    body: "ABDI Institute berhak membatasi, membekukan sementara, atau menonaktifkan akun apabila ditemukan indikasi penyalahgunaan sistem, manipulasi pembayaran, penggunaan skrip otomatis, atau tindakan yang mengganggu kenyamanan peserta maupun mentor lainnya.",
  },
];

export default function KetentuanLayananPage() {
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
            Dokumen Resmi Platform
          </p>
          <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-4xl">
            Ketentuan Layanan
          </h1>
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-sky-100/85 sm:text-sm">
            Aturan penggunaan layanan pembelajaran digital, simulasi CAT, serta
            aktivasi paket langganan di ABDI Institute.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="space-y-6 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-9">
          {TERMS_SECTIONS.map((sec) => (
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
              href="/kebijakan-privasi"
              className="font-bold text-[#0c4f82] underline-offset-2 hover:underline"
            >
              Baca Kebijakan Privasi &rarr;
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

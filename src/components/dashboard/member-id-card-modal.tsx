"use client";

import { useMemo, useState } from "react";
import type { DashboardUserSummary } from "@/components/dashboard-shell";
import {
  downloadMemberIdCardPdf,
  formatCardDateId,
  getMemberCode,
  getMemberInitials,
  getWebsiteBaseUrl,
} from "@/lib/member-id-card-pdf";
import { generateQrMatrix } from "@/lib/qr-matrix";

function QrSvgBox({ url }: { url: string }) {
  const matrix = useMemo(() => generateQrMatrix(url), [url]);
  const count = matrix.length;
  const quiet = 2;
  const viewSize = count + quiet * 2;

  return (
    <svg
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      role="img"
      aria-label={`QR Code menuju website ${url}`}
      shapeRendering="crispEdges"
      className="h-24 w-24 rounded-xl border border-slate-300 bg-white p-1 shadow-2xs"
    >
      <rect width={viewSize} height={viewSize} fill="#ffffff" />
      {matrix.map((row, r) =>
        row.map((dark, c) =>
          dark ? (
            <rect
              key={`${r}-${c}`}
              x={c + quiet}
              y={r + quiet}
              width={1}
              height={1}
              fill="#04182b"
            />
          ) : null,
        ),
      )}
    </svg>
  );
}

export function MemberIdCardModal({
  user,
  onClose,
}: {
  user: DashboardUserSummary;
  onClose: () => void;
}) {
  const [downloading, setDownloading] = useState(false);

  const initials = getMemberInitials(user.name, user.email);
  const memberCode = getMemberCode(user.id);
  const websiteUrl = getWebsiteBaseUrl();

  const structuredRows = [
    { label: "ID Member", value: `#${memberCode}`, accent: false },
    {
      label: "Paket Aktif",
      value: user.planName?.trim() || "Member Pro",
      accent: true,
    },
    { label: "Instansi", value: user.institution?.trim() || "-", accent: false },
    { label: "Domisili", value: user.domicile?.trim() || "-", accent: false },
  ];

  function handleDownloadPdf() {
    setDownloading(true);
    try {
      downloadMemberIdCardPdf({
        id: user.id,
        name: user.name,
        email: user.email,
        institution: user.institution,
        domicile: user.domicile,
        planName: user.planName,
        subscriptionStartsAt: user.subscriptionStartsAt,
        subscriptionEndsAt: user.subscriptionEndsAt,
        websiteUrl,
      });
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau ID Card Member Pro"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[94vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
        {/* Header Modal */}
        <div className="flex items-center justify-between pb-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Pratinjau ID Card Member Pro
            </h2>
            <p className="text-xs text-slate-500">
              Kartu identitas resmi keanggotaan aktif Anda
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau ID Card"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 transition hover:bg-slate-200"
          >
            ✕
          </button>
        </div>

        {/* ==================== PRATINJAU KARTU ID ==================== */}
        <div className="rounded-[30px] bg-[#04182b] p-2.5 shadow-xl">
          <div className="overflow-hidden rounded-[24px] bg-gradient-to-b from-[#f2f8ff] to-white">
            {/* Bagian Header Atas Bermotif Kotak Geometris Ocean Blue */}
            <div className="relative h-34 overflow-hidden bg-[linear-gradient(135deg,#0e5b96_0%,#072c4d_58%,#04182b_100%)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 grid grid-cols-6 grid-rows-3"
              >
                {Array.from({ length: 18 }).map((_, idx) => {
                  const r = Math.floor(idx / 6);
                  const c = idx % 6;
                  const showTile = (r + c) % 2 === 0;
                  return (
                    <div
                      key={idx}
                      className={
                        showTile
                          ? r === 0
                            ? "bg-sky-400/15"
                            : "bg-white/6"
                          : "bg-transparent"
                      }
                    />
                  );
                })}
              </div>

              <div className="relative z-10 flex items-center justify-between px-5 pt-4 text-[10px] font-extrabold tracking-wider uppercase">
                <span className="text-[#F3D77D]">ABDI Institute</span>
                <span className="text-sky-200/85">Official Pro ID Card</span>
              </div>

              {/* 3 Lingkaran Ikon Kecil di Kanan Bawah Header */}
              <div
                aria-hidden="true"
                className="absolute right-4 bottom-3 z-10 flex items-center gap-2"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/92 text-[#0c4f82] shadow-2xs">
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                  >
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                  </svg>
                </span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/92 text-[#0c4f82] shadow-2xs">
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/92 text-[#B88928] shadow-2xs">
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </span>
              </div>
            </div>

            {/* Bagian Bawah Kartu ID */}
            <div className="relative px-5 pb-5">
              {/* Lingkaran Putih Tebal Berisi Inisial Nama */}
              <div className="-mt-11 flex h-21 w-21 items-center justify-center rounded-full bg-white p-1.5 shadow-md">
                <div className="flex h-full w-full items-center justify-center rounded-full bg-[linear-gradient(135deg,#1166a8_0%,#072c4d_100%)] text-2xl font-black tracking-tight text-white">
                  {initials}
                </div>
              </div>

              {/* Baris Nama + Centang Biru Verified & Pill MEMBER PRO */}
              <div className="mt-3 flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="truncate text-lg font-extrabold text-[#04182b]">
                      {user.name}
                    </h3>
                    <svg
                      aria-label="Terverifikasi Member Pro"
                      className="h-4.5 w-4.5 shrink-0 text-[#1d9bf0]"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M22.5 12.5c0-1.58-.875-2.95-2.148-3.6.154-.435.238-.905.238-1.4 0-2.21-1.71-3.998-3.818-3.998-.47 0-.92.084-1.336.25C14.818 2.415 13.51 1.5 12 1.5s-2.816.917-3.437 2.25c-.415-.165-.866-.25-1.336-.25-2.11 0-3.818 1.79-3.818 4 0 .494.083.964.237 1.4-1.272.65-2.147 2.018-2.147 3.6 0 1.495.782 2.798 1.942 3.486-.02.17-.032.34-.032.514 0 2.21 1.708 4 3.818 4 .47 0 .92-.086 1.335-.25.62 1.334 1.926 2.25 3.437 2.25 1.512 0 2.818-.916 3.437-2.25.415.163.865.248 1.336.248 2.11 0 3.818-1.79 3.818-4 0-.174-.012-.344-.033-.513 1.158-.687 1.943-1.99 1.943-3.484zm-6.616-3.334l-4.334 6.5c-.145.217-.382.334-.625.334-.143 0-.288-.04-.416-.126l-.115-.094-2.415-2.415c-.293-.293-.293-.768 0-1.06s.768-.294 1.06 0l1.77 1.767 3.825-5.74c.23-.345.696-.436 1.04-.207.346.23.44.696.21 1.04z" />
                    </svg>
                  </div>
                  <p className="truncate text-[11px] font-semibold text-slate-500">
                    @{memberCode} • {user.email}
                  </p>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#072c4d] px-3 py-1.5 text-[10px] font-extrabold tracking-wide text-white shadow-xs">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#F3D77D]"
                  />
                  MEMBER PRO
                </span>
              </div>

              {/* Format Data Terstruktur (Kiri) + QR Code Website (Kanan) */}
              <div className="mt-4 flex items-center gap-3">
                <dl className="min-w-0 flex-1 divide-y divide-slate-100 rounded-2xl border border-sky-100 bg-white px-3.5 py-2 shadow-2xs">
                  {structuredRows.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-2 py-1.5 text-[11px]"
                    >
                      <dt className="shrink-0 font-bold tracking-wide text-slate-500 uppercase">
                        {row.label}
                      </dt>
                      <dd
                        className={`truncate text-right font-extrabold ${
                          row.accent ? "text-[#0c4f82]" : "text-slate-900"
                        }`}
                      >
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="flex shrink-0 flex-col items-center">
                  <QrSvgBox url={websiteUrl} />
                  <span className="mt-1.5 text-[9px] font-extrabold tracking-wider text-[#072c4d] uppercase">
                    Scan Website
                  </span>
                </div>
              </div>

              {/* 2 Kolom Masa Berlaku di Bawah */}
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-sky-100 pt-3.5 text-xs">
                <div>
                  <span className="font-extrabold text-[#072c4d]">
                    {formatCardDateId(user.subscriptionStartsAt)}
                  </span>{" "}
                  <span className="font-medium text-slate-500">Mulai Aktif</span>
                </div>
                <div className="text-right">
                  <span className="font-extrabold text-[#9A701C]">
                    {formatCardDateId(user.subscriptionEndsAt)}
                  </span>{" "}
                  <span className="font-medium text-slate-500">Berlaku s/d</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tombol Aksi Unduh PDF */}
        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-10 cursor-pointer rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
          >
            Tutup
          </button>
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadPdf}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#072c4d] px-5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#04182b] disabled:opacity-60"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>{downloading ? "Menyiapkan PDF..." : "Download PDF"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

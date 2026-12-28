"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  compressImageFileToWebp,
  uploadFileClient,
  validateClientImageFile,
} from "@/lib/client-upload";
import type { DashboardUserSummary } from "@/components/dashboard-shell";
import { ProfileCompletionModal } from "@/components/profile-completion-modal";
import {
  createClientIdempotencyKey,
  formatPlanDurationLabel,
  formatRupiah,
  isLifetimeDuration,
  preventEnterSubmitOnInputs,
  type AdminOrderItem,
  type AdminPaymentMethodItem,
  type AdminPlanItem,
} from "@/components/billing/billing-types";

export function UserSubPilihanPaket({
  isPremium,
  isLifetimePro = false,
  userSummary,
  plans,
  methods,
  activeOngoingOrder,
  activeFreePlanIds = [],
  waitingFreePlanIds = [],
  initialClaimPlanId = "",
  onCheckoutOrder,
  onClaimFreePlan,
}: {
  isPremium: boolean;
  isLifetimePro?: boolean;
  userSummary: DashboardUserSummary;
  plans: AdminPlanItem[];
  methods: AdminPaymentMethodItem[];
  activeOngoingOrder: AdminOrderItem | null;
  activeFreePlanIds?: string[];
  waitingFreePlanIds?: string[];
  initialClaimPlanId?: string;
  onCheckoutOrder: (payload: {
    planId: string;
    paymentMethodId: string;
    idempotencyKey: string;
  }) => Promise<{ ok: boolean; message?: string; error?: string }>;
  onClaimFreePlan: (payload: {
    planId: string;
    proofUrl: string;
    userNote?: string;
    idempotencyKey: string;
  }) => Promise<{ ok: boolean; message?: string; error?: string }>;
}) {
  const router = useRouter();
  const [selectedPlan, setSelectedPlan] = useState<AdminPlanItem | null>(null);
  const [pendingProPlanForProfile, setPendingProPlanForProfile] =
    useState<AdminPlanItem | null>(null);
  const [localProfileCompleted, setLocalProfileCompleted] = useState(false);
  const [selectedMethodId, setSelectedMethodId] = useState<string>(
    methods[0]?.id ?? "",
  );
  const [formError, setFormError] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    createClientIdempotencyKey(),
  );

  // State Modal Klaim Paket Tryout Gratis Bersyarat
  const [claimPlan, setClaimPlan] = useState<AdminPlanItem | null>(() => {
    if (!initialClaimPlanId || isPremium) return null;
    const match = plans.find(
      (p) => p.id === initialClaimPlanId && !p.coversAll,
    );
    if (
      !match ||
      activeFreePlanIds.includes(match.id) ||
      waitingFreePlanIds.includes(match.id)
    ) {
      return null;
    }
    return match;
  });
  const [claimProofUrl, setClaimProofUrl] = useState("");
  const [claimLocalPreviewUrl, setClaimLocalPreviewUrl] = useState("");
  const [claimProofInfo, setClaimProofInfo] = useState("");
  const [claimUploading, setClaimUploading] = useState(false);
  const [claimNote, setClaimNote] = useState("");
  const [claimError, setClaimError] = useState("");
  const [claimIdemKey, setClaimIdemKey] = useState(() =>
    createClientIdempotencyKey(),
  );

  useEffect(() => {
    return () => {
      if (claimLocalPreviewUrl) {
        URL.revokeObjectURL(claimLocalPreviewUrl);
      }
    };
  }, [claimLocalPreviewUrl]);

  const activeMethod =
    methods.find((m) => m.id === selectedMethodId) ?? methods[0] ?? null;

  const isProfileReady = Boolean(
    userSummary.isProfileComplete || localProfileCompleted,
  );

  function openCheckoutModal(plan: AdminPlanItem) {
    if (!isProfileReady) {
      setPendingProPlanForProfile(plan);
      return;
    }
    setSelectedPlan(plan);
    setSelectedMethodId(methods[0]?.id ?? "");
    setFormError("");
    setIdempotencyKey(createClientIdempotencyKey());
  }

  function openClaimFreeModal(plan: AdminPlanItem) {
    setClaimPlan(plan);
    setClaimProofUrl("");
    setClaimLocalPreviewUrl("");
    setClaimProofInfo("");
    setClaimNote("");
    setClaimError("");
    setClaimIdemKey(createClientIdempotencyKey());
  }

  async function handleClaimProofFileChange(e: ChangeEvent<HTMLInputElement>) {
    const rawFile = e.target.files?.[0];
    e.target.value = "";
    if (!rawFile) return;

    // Reset bukti sebelumnya agar foto lama tidak ikut terkirim bila unggahan baru ini gagal
    setClaimError("");
    setClaimProofUrl("");
    setClaimProofInfo("");

    const validationErr = await validateClientImageFile(rawFile);
    if (validationErr) {
      setClaimLocalPreviewUrl("");
      setClaimError(validationErr);
      return;
    }

    // 1. Tampilkan preview INSTAN (0 ms) dari memori lokal browser ala WhatsApp
    setClaimLocalPreviewUrl(URL.createObjectURL(rawFile));
    setClaimUploading(true);

    try {
      const compressed = await compressImageFileToWebp(rawFile, 1280, 0.74);
      const res = await uploadFileClient({ file: compressed, folder: "proofs" });
      if (!res.ok) {
        setClaimLocalPreviewUrl("");
        setClaimProofUrl("");
        setClaimError(res.error);
        return;
      }
      setClaimProofUrl(res.url);
      setClaimProofInfo(
        `Bukti siap dikirim (${Math.max(1, Math.round(compressed.size / 1024))} KB • Terkompresi cepat)`,
      );
    } catch (err) {
      setClaimLocalPreviewUrl("");
      setClaimProofUrl("");
      setClaimError(
        err instanceof Error
          ? err.message
          : "Gagal memproses unggahan gambar bukti syarat. Silakan pilih ulang gambar.",
      );
    } finally {
      setClaimUploading(false);
    }
  }

  async function handleSubmitCheckout(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedPlan) return;

    setFormError("");
    if (!activeMethod) {
      setFormError(
        "Admin belum mengatur metode rekening/QRIS aktif. Silakan hubungi Admin.",
      );
      return;
    }

    const res = await onCheckoutOrder({
      planId: selectedPlan.id,
      paymentMethodId: activeMethod.id,
      idempotencyKey,
    });

    if (res.ok) {
      setSelectedPlan(null);
    } else {
      setFormError(
        res.error || "Gagal membuat pesanan. Silakan coba beberapa saat lagi.",
      );
      setIdempotencyKey(createClientIdempotencyKey());
    }
  }

  async function handleSubmitFreeClaim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!claimPlan) return;

    setClaimError("");
    if (!claimProofUrl) {
      setClaimError(
        "Unggah foto screenshot bukti pemenuhan syarat terlebih dahulu.",
      );
      return;
    }

    const res = await onClaimFreePlan({
      planId: claimPlan.id,
      proofUrl: claimProofUrl,
      userNote: claimNote.trim(),
      idempotencyKey: claimIdemKey,
    });

    if (res.ok) {
      setClaimPlan(null);
    } else {
      setClaimError(
        res.error ||
        "Gagal mengirim klaim akses gratis. Silakan periksa bukti Anda lalu coba lagi.",
      );
      setClaimIdemKey(createClientIdempotencyKey());
    }
  }

  return (
    <div className="space-y-5">
      {/* Banner Info Jika Peserta Memiliki Pesanan Pro Aktif */}
      {activeOngoingOrder && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 shadow-2xs">
          <div>
            <p className="font-extrabold text-amber-900">
              {activeOngoingOrder.status === "PENDING"
                ? `Pesanan #${activeOngoingOrder.invoiceNo} Sedang Dalam Proses Pembayaran`
                : `Pesanan #${activeOngoingOrder.invoiceNo} Sedang Menunggu Accept Admin`}
            </p>
            <p className="mt-0.5 text-amber-900/85">
              Paket <strong>{activeOngoingOrder.planName}</strong> (
              {formatRupiah(activeOngoingOrder.totalAmount)}). Buka halaman{" "}
              <strong>Pesanan &amp; Invoice</strong> untuk melihat batas waktu
              pembayaran atau status verifikasinya.
            </p>
          </div>
          <Link
            href="/dashboard/billing/invoice"
            className="inline-flex h-9 shrink-0 items-center rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-4 text-xs font-extrabold text-[#04182b] shadow-2xs transition hover:brightness-105"
          >
            Buka Pesanan &amp; Invoice
          </Link>
        </div>
      )}

      <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5">
          <div>
            <h1 className="text-base font-extrabold text-slate-900 sm:text-lg">
              Pilihan Paket Belajar &amp; Program Tryout
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              {isPremium
                ? "Anda sudah berstatus Member Pro. Seluruh modul PDF & simulasi tryout sudah terbuka penuh."
                : "Pilih Paket Pro untuk membuka seluruh modul PDF & tryout, atau klaim program Tryout Gratis dengan memenuhi syarat Admin."}
            </p>
          </div>

          <Link
            href="/dashboard/billing/invoice"
            className="inline-flex h-9 items-center rounded-xl border border-[#072c4d] bg-white px-3.5 text-xs font-extrabold text-[#072c4d] transition hover:bg-sky-50"
          >
            Lihat Pesanan &amp; Klaim
          </Link>
        </div>

        {plans.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-200 py-14 text-center">
            <p className="text-sm font-bold text-slate-700">
              Belum ada paket langganan yang tersedia saat ini.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Silakan hubungi Admin melalui menu Chat untuk informasi paket Pro.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {plans.map((p) => {
              const isFreeConditional = !p.coversAll;
              const isFeatured = !isFreeConditional && p.isPopular;
              const isFreeAlreadyActive = activeFreePlanIds.includes(p.id);
              const isFreeWaiting = waitingFreePlanIds.includes(p.id);
              const customBullets = p.description
                .split(/\r?\n/)
                .map((line) => line.replace(/^[-•*✓✔]\s*/, "").trim())
                .filter(Boolean);
              const cardBullets =
                customBullets.length > 0
                  ? customBullets.slice(0, 8)
                  : isFreeConditional
                    ? [
                      isLifetimeDuration(p.durationDays)
                        ? "Lifetime Access"
                        : `Masa aktif penuh ${p.durationDays} hari`,
                      `Buka penuh ${p.tryoutTitles.length || p.tryoutIds.length} Paket Tryout CAT pilihan`,
                      "Penilaian Passing Grade & pembahasan lengkap",
                      "Wajib memenuhi syarat pendaftaran Admin",
                    ]
                    : [
                      "Buka seluruh bab Modul Materi PDF",
                      "Buka seluruh soal & pembahasan CAT",
                      "Cetak ID Card Resmi Member Pro (PDF)",
                      "Akses penuh ruang Konsultasi Mentor",
                    ];

              return (
                <div
                  key={p.id}
                  className={`relative flex flex-col justify-between overflow-hidden rounded-3xl border p-6 transition ${isFeatured
                    ? "border-2 border-[#C89B3C] bg-[linear-gradient(145deg,#FFFDF4_0%,#FCE7A2_45%,#DFB448_100%)] shadow-[0_18px_42px_-14px_rgba(215,174,70,0.4)]"
                    : isFreeConditional
                      ? "border border-slate-300/40 bg-[linear-gradient(155deg,#1E293B_0%,#334155_54%,#475569_100%)] text-white shadow-[0_18px_40px_-14px_rgba(15,23,42,0.35)] ring-1 ring-white/10"
                      : "border-slate-200 bg-white shadow-2xs"
                    }`}
                >
                  {/* Pita Sudut MOST POPULAR (Pro) atau FREE ACCESS (Gratis Bersyarat) */}
                  {isFeatured && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 right-0 h-28 w-28 overflow-hidden"
                    >
                      <div className="absolute top-[24px] -right-[44px] w-[164px] rotate-45 bg-[#04182b] py-1.5 text-center text-[9px] font-black tracking-[0.14em] text-[#F3D77D] uppercase shadow-md ring-1 ring-[#F3D77D]/45">
                        MOST POPULAR
                      </div>
                    </div>
                  )}

                  {isFreeConditional && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 right-0 h-28 w-28 overflow-hidden"
                    >
                      <div className="absolute top-[24px] -right-[44px] w-[164px] rotate-45 bg-[linear-gradient(135deg,#F8FAFC_0%,#E2E8F0_55%,#CBD5E1_100%)] py-1.5 text-center text-[9px] font-black tracking-[0.14em] text-[#0F172A] uppercase shadow-md ring-1 ring-white/80">
                        FREE ACCESS
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="flex flex-wrap items-center gap-2 pr-14">
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${isFeatured
                          ? "bg-[#04182b] text-[#F3D77D]"
                          : isFreeConditional
                            ? "bg-white/15 text-slate-100 ring-1 ring-white/25"
                            : "bg-[#072c4d] text-white"
                          }`}
                      >
                        {isLifetimeDuration(p.durationDays)
                          ? "Lifetime Access"
                          : `Masa Aktif ${p.durationDays} Hari`}
                      </span>
                      {isFreeConditional && (
                        <span className="rounded-full bg-slate-200/15 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-200 uppercase ring-1 ring-slate-300/35">
                          Gratis
                        </span>
                      )}
                    </div>

                    <h2
                      className={`mt-4 text-lg font-extrabold ${isFreeConditional ? "text-white" : "text-[#04182b]"
                        }`}
                    >
                      {p.name}
                    </h2>
                    <p
                      className={`mt-1.5 text-3xl font-black ${isFeatured
                        ? "text-[#04182b]"
                        : isFreeConditional
                          ? "text-slate-50"
                          : "text-[#072c4d]"
                        }`}
                    >
                      {isFreeConditional ? "Rp 0" : formatRupiah(p.price)}
                    </p>

                    <ul
                      className={`mt-4 space-y-2 border-t pt-4 text-xs font-semibold ${isFeatured
                        ? "border-[#04182b]/15 text-[#04182b]"
                        : isFreeConditional
                          ? "border-white/15 text-slate-100/95"
                          : "border-slate-200/80 text-slate-700"
                        }`}
                    >
                      {cardBullets.map((bullet, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${isFeatured
                              ? "bg-[#04182b] text-[#F3D77D]"
                              : isFreeConditional
                                ? "bg-slate-200 text-[#0F172A]"
                                : "bg-sky-100 text-[#072c4d]"
                              }`}
                          >
                          </span>
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {isFreeConditional ? (
                    <button
                      type="button"
                      disabled={
                        isPremium || isFreeAlreadyActive || isFreeWaiting
                      }
                      onClick={() => openClaimFreeModal(p)}
                      className={`mt-6 h-11 w-full rounded-xl px-4 text-xs font-extrabold shadow-sm transition ${isPremium
                        ? "cursor-not-allowed border border-white/20 bg-white/10 text-slate-300"
                        : isFreeAlreadyActive
                          ? "cursor-not-allowed border border-slate-300/45 bg-white/15 text-white ring-1 ring-white/20"
                          : isFreeWaiting
                            ? "cursor-not-allowed bg-amber-300/20 text-amber-100 ring-1 ring-amber-300/40"
                            : "cursor-pointer bg-[linear-gradient(135deg,#F8FAFC_0%,#E2E8F0_55%,#CBD5E1_100%)] text-[#0F172A] hover:brightness-105"
                        }`}
                    >
                      {isPremium
                        ? "Sudah Termasuk di Paket Pro Anda"
                        : isFreeAlreadyActive
                          ? "Akses Gratis Sudah Aktif"
                          : isFreeWaiting
                            ? "Menunggu Verifikasi Syarat Admin"
                            : "Klaim dengan Syarat"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={Boolean(activeOngoingOrder) || isLifetimePro}
                      onClick={() => openCheckoutModal(p)}
                      className={`mt-6 h-11 w-full cursor-pointer rounded-xl px-5 text-xs font-extrabold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${isFeatured
                        ? "bg-[#04182b] text-[#F3D77D] hover:bg-[#072c4d] hover:text-white"
                        : "bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] text-[#04182b] hover:brightness-105"
                        }`}
                    >
                      {isLifetimePro
                        ? "Sudah Aktif Lifetime Access"
                        : activeOngoingOrder
                          ? "Selesaikan Pesanan Aktif Dulu"
                          : isPremium
                            ? "Checkout Perpanjangan Pro"
                            : "Pilih Paket & Checkout"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ==================== MODAL 1: CHECKOUT PAKET PRO BERBAYAR ==================== */}
      {selectedPlan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Checkout paket ${selectedPlan.name}`}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-extrabold text-[#0c4f82] uppercase">
                  Konfirmasi Checkout Pro
                </span>
                <h2 className="mt-1.5 text-lg font-extrabold text-slate-900">
                  {selectedPlan.name}
                </h2>
                <p className="text-xs font-semibold text-slate-500">
                  Durasi Masa Aktif:{" "}
                  {formatPlanDurationLabel(selectedPlan.durationDays)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
              </button>
            </div>

            <form
              onSubmit={handleSubmitCheckout}
              onKeyDown={preventEnterSubmitOnInputs}
              className="mt-4 space-y-4 text-xs"
            >
              {formError && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 font-bold text-red-800">
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-between rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-3.5">
                <span className="font-bold text-slate-700">Total Tagihan</span>
                <span className="text-xl font-black text-[#9A701C]">
                  {formatRupiah(selectedPlan.price)}
                </span>
              </div>

              <div>
                <p className="font-extrabold text-slate-800">
                  Pilih Metode Pembayaran Manual
                </p>
                {methods.length === 0 ? (
                  <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
                    Admin belum menambahkan rekening atau QRIS aktif.
                  </p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {methods.map((m) => {
                      const active = activeMethod?.id === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedMethodId(m.id)}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3.5 py-3 text-left transition ${active
                            ? "border-[#072c4d] bg-sky-50/70 ring-2 ring-[#072c4d]/15"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                            }`}
                        >
                          <div>
                            <p className="font-extrabold text-slate-900">
                              {m.name}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {m.accountNumber
                                ? `${m.accountNumber}${m.accountName ? ` a.n. ${m.accountName}` : ""}`
                                : m.qrisImageUrl
                                  ? "Pembayaran Scan Barcode QRIS"
                                  : "Transfer Manual"}
                            </p>
                          </div>
                          <span
                            className={`h-4 w-4 rounded-full border-2 ${active
                              ? "border-[#072c4d] bg-[#072c4d]"
                              : "border-slate-300"
                              }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600">
                Batas waktu pembayaran adalah <strong>24 jam</strong> sejak
                checkout. Nomor rekening / barcode QRIS beserta tombol{" "}
                <strong>Upload Bukti Bayar</strong> akan langsung tersedia pada
                kartu pesanan Anda di menu <strong>Pesanan &amp; Invoice</strong>.
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedPlan(null)}
                  className="h-10 cursor-pointer rounded-xl border border-slate-200 px-4 font-bold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={methods.length === 0}
                  className="h-10 cursor-pointer rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-5 font-extrabold text-[#04182b] shadow-sm transition hover:brightness-105 disabled:opacity-50"
                >
                  Buat Pesanan (Checkout)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL 2: KLAIM PAKET TRYOUT GRATIS BERSYARAT (TANPA REKENING / KODE UNIK) ==================== */}
      {claimPlan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Klaim akses gratis ${claimPlan.name}`}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-800 uppercase">
                  Klaim Akses Tryout Gratis • Rp 0
                </span>
                <h2 className="mt-1.5 text-lg font-extrabold text-slate-900">
                  {claimPlan.name}
                </h2>
                <p className="text-xs font-semibold text-slate-500">
                  Masa Aktif setelah disetujui:{" "}
                  {formatPlanDurationLabel(claimPlan.durationDays)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setClaimPlan(null)}
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleSubmitFreeClaim}
              onKeyDown={preventEnterSubmitOnInputs}
              className="mt-4 space-y-4 text-xs"
            >
              {claimError && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 font-bold text-red-800">
                  {claimError}
                </div>
              )}

              {/* Daftar Tryout yang Akan Terbuka */}
              {claimPlan.tryoutTitles.length > 0 && (
                <div className="rounded-2xl border border-sky-200/80 bg-sky-50/60 p-3.5">
                  <p className="text-[11px] font-extrabold text-[#072c4d]">
                    Paket Simulasi CAT yang Akan Terbuka:
                  </p>
                  <ul className="mt-1.5 space-y-1 text-[11px] font-bold text-slate-800">
                    {claimPlan.tryoutTitles.map((t, idx) => (
                      <li key={idx} className="flex items-center gap-1.5">
                        <span className="text-slate-700"></span>
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Kotak Persyaratan Resmi dari Admin */}
              <div className="rounded-2xl border border-slate-300 bg-slate-50 p-4">
                <p className="text-xs font-extrabold text-slate-900">
                  Persyaratan Wajib Sebelum Klaim:
                </p>
                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed font-medium text-slate-700">
                  {claimPlan.requirementsText ||
                    "Penuhi persyaratan yang ditentukan Admin lalu unggah bukti screenshot di bawah ini."}
                </p>
              </div>

              {/* Upload 1 Gambar Bukti (Otomatis Kompresi WebP Ringan) */}
              <div>
                <label
                  htmlFor="claim-free-proof-file"
                  className="mb-1.5 block font-extrabold text-slate-800"
                >
                  Unggah Foto Bukti Pemenuhan Syarat{" "}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  id="claim-free-proof-file"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={claimUploading}
                  onChange={handleClaimProofFileChange}
                  className="block w-full cursor-pointer rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#1E293B] file:px-3.5 file:py-1.5 file:text-xs file:font-bold file:text-white hover:file:bg-[#0F172A]"
                />
                {claimProofInfo && (
                  <p className="mt-1.5 text-[11px] font-bold text-[#072c4d]">
                    {claimProofInfo}
                  </p>
                )}
                {(claimLocalPreviewUrl || claimProofUrl) && (
                  <div className="relative mt-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                    <img
                      src={claimLocalPreviewUrl || claimProofUrl}
                      alt="Pratinjau bukti syarat"
                      onError={() => {
                        setClaimLocalPreviewUrl("");
                        setClaimProofUrl("");
                        setClaimProofInfo("");
                        setClaimError(
                          "Gagal memuat pratinjau gambar bukti. Silakan pilih ulang screenshot Anda.",
                        );
                      }}
                      className={`max-h-44 w-full rounded-lg object-contain transition-opacity ${claimUploading ? "opacity-75" : "opacity-100"
                        }`}
                    />
                    {claimUploading && (
                      <div className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 px-3 py-1 text-[10px] font-extrabold text-white shadow-sm backdrop-blur-xs">
                        <span className="h-2 w-2 animate-ping rounded-full bg-sky-300" />
                        <span>Menyiapkan gambar...</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="claim-free-note"
                  className="mb-1 block font-bold text-slate-700"
                >
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  id="claim-free-note"
                  type="text"
                  maxLength={200}
                  value={claimNote}
                  onChange={(e) => setClaimNote(e.target.value)}
                  placeholder="Contoh: Username IG @namaanda"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3.5 text-xs font-medium text-slate-900 focus:border-[#072c4d] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setClaimPlan(null)}
                  className="h-10 cursor-pointer rounded-xl border border-slate-200 px-4 font-bold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={claimUploading || !claimProofUrl}
                  className="h-10 cursor-pointer rounded-xl bg-[#1E293B] px-5 font-extrabold text-white shadow-sm transition hover:bg-[#0F172A] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Kirim Bukti Syarat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL 3: GERBANG DATA DIRI SEBELUM CHECKOUT PRO ==================== */}
      {pendingProPlanForProfile && (
        <ProfileCompletionModal
          mode="checkout-required"
          planName={pendingProPlanForProfile.name}
          initialValues={{
            name: userSummary.name === "Peserta" ? "" : userSummary.name,
            gender: userSummary.gender ?? "",
            whatsappLocal: userSummary.whatsapp?.startsWith("62")
              ? userSummary.whatsapp.slice(2)
              : (userSummary.whatsapp ?? ""),
            domicile: userSummary.domicile ?? "",
            institution: userSummary.institution ?? "",
          }}
          onClose={() => setPendingProPlanForProfile(null)}
          onCompleted={() => {
            const planToOpen = pendingProPlanForProfile;
            setLocalProfileCompleted(true);
            setPendingProPlanForProfile(null);
            router.refresh();
            if (planToOpen) {
              setSelectedPlan(planToOpen);
              setSelectedMethodId(methods[0]?.id ?? "");
              setFormError("");
              setIdempotencyKey(createClientIdempotencyKey());
            }
          }}
        />
      )}
    </div>
  );
}

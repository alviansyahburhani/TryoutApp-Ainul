"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  createClientIdempotencyKey,
  formatRupiah,
  preventEnterSubmitOnInputs,
  type AdminOrderItem,
  type AdminPaymentMethodItem,
  type AdminPlanItem,
} from "@/components/billing/billing-types";

export function UserSubPilihanPaket({
  isPremium,
  plans,
  methods,
  waitingOrder,
  onSubmitOrderWithProof,
}: {
  isPremium: boolean;
  plans: AdminPlanItem[];
  methods: AdminPaymentMethodItem[];
  waitingOrder: AdminOrderItem | null;
  onSubmitOrderWithProof: (payload: {
    planId: string;
    paymentMethodId: string;
    proofUrl: string;
    userNote: string;
    idempotencyKey: string;
  }) => Promise<boolean>;
}) {
  const [selectedPlan, setSelectedPlan] = useState<AdminPlanItem | null>(null);
  const [selectedMethodId, setSelectedMethodId] = useState<string>(
    methods[0]?.id ?? "",
  );
  const [proofUrl, setProofUrl] = useState("");
  const [userNote, setUserNote] = useState("");
  const [uploadingProof, setUploadingProof] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    createClientIdempotencyKey(),
  );

  const activeMethod =
    methods.find((m) => m.id === selectedMethodId) ?? methods[0] ?? null;

  function openCheckoutModal(plan: AdminPlanItem) {
    setSelectedPlan(plan);
    setSelectedMethodId(methods[0]?.id ?? "");
    setProofUrl("");
    setUserNote("");
    setFormError("");
    setIdempotencyKey(createClientIdempotencyKey());
  }

  async function handleCopyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  }

  async function handleUploadProofFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError("");
    setUploadingProof(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "proofs");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data?.url) {
        setFormError(data?.error || "Gagal mengunggah foto bukti bayar.");
      } else {
        setProofUrl(String(data.url));
      }
    } catch {
      setFormError("Terjadi kesalahan jaringan saat mengunggah bukti bayar.");
    } finally {
      setUploadingProof(false);
      e.target.value = "";
    }
  }

  async function handleSubmitCheckout(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedPlan) return;

    if (!activeMethod) {
      setFormError(
        "Admin belum mengatur metode rekening/QRIS aktif. Silakan hubungi Admin via Chat.",
      );
      return;
    }
    if (!proofUrl.trim()) {
      setFormError(
        "Mohon unggah foto atau screenshot bukti pembayaran terlebih dahulu.",
      );
      return;
    }

    const ok = await onSubmitOrderWithProof({
      planId: selectedPlan.id,
      paymentMethodId: activeMethod.id,
      proofUrl,
      userNote: userNote.trim(),
      idempotencyKey,
    });

    if (ok) {
      setSelectedPlan(null);
    } else {
      setIdempotencyKey(createClientIdempotencyKey());
    }
  }

  return (
    <div className="space-y-5">
      {/* Banner Info Jika Ada Pesanan yang Masih Menunggu Verifikasi Admin */}
      {waitingOrder && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 shadow-2xs">
          <div>
            <p className="font-extrabold text-amber-900">
              Bukti Pembayaran #{waitingOrder.invoiceNo} Sedang Menunggu Verifikasi Admin
            </p>
            <p className="mt-0.5 text-amber-900/85">
              Paket <strong>{waitingOrder.planName}</strong> ({formatRupiah(waitingOrder.totalAmount)}) sedang diperiksa Admin. Begitu disetujui, paket Pro dan Invoice PDF Anda langsung aktif.
            </p>
          </div>
          <Link
            href="/dashboard/billing/invoice"
            className="inline-flex h-9 shrink-0 items-center rounded-xl bg-amber-900 px-3.5 text-xs font-extrabold text-white hover:bg-amber-950"
          >
            Cek Riwayat Invoice
          </Link>
        </div>
      )}

      <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5">
          <div>
            <h1 className="text-base font-extrabold text-slate-900 sm:text-lg">
              Pilihan Paket Langganan Pro
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              {isPremium
                ? "Anda sudah berstatus Member Pro. Pembelian paket baru akan otomatis menambahkan masa aktif setelah tanggal berakhir paket Anda saat ini."
                : "Pilih paket Pro sesuai target belajar Anda untuk membuka seluruh bab modul PDF, semua soal tryout CAT, dan ID Card Member Pro."}
            </p>
          </div>

          <Link
            href="/dashboard/billing/aktif"
            className="inline-flex h-9 items-center rounded-xl border border-[#072c4d] bg-white px-3.5 text-xs font-extrabold text-[#072c4d] transition hover:bg-sky-50"
          >
            Lihat Paket Aktif Saya
          </Link>
        </div>

        {plans.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-200 py-14 text-center">
            <p className="text-sm font-bold text-slate-700">
              Belum ada paket langganan yang tersedia saat ini.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Silakan hubungi Mentor melalui menu Konsultasi untuk informasi pendaftaran paket Pro.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {plans.map((p, idx) => {
              const isFeatured = idx === 0 || plans.length === 1;
              return (
                <div
                  key={p.id}
                  className={`relative flex flex-col justify-between rounded-3xl border p-6 transition ${
                    isFeatured
                      ? "border-[#0c4f82] bg-gradient-to-b from-sky-50/60 to-white shadow-sm"
                      : "border-slate-200 bg-white shadow-2xs"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#072c4d] px-3 py-1 text-[11px] font-extrabold text-white">
                        Masa Aktif {p.durationDays} Hari
                      </span>
                      {isFeatured && (
                        <span className="rounded-full bg-[#f04e18]/15 px-2.5 py-0.5 text-[10px] font-extrabold text-[#f04e18] uppercase">
                          Populer
                        </span>
                      )}
                    </div>

                    <h2 className="mt-4 text-lg font-extrabold text-slate-900">
                      {p.name}
                    </h2>
                    <p className="mt-1.5 text-3xl font-black text-[#072c4d]">
                      {formatRupiah(p.price)}
                    </p>

                    <p className="mt-3 text-xs leading-relaxed text-slate-600">
                      {p.description ||
                        "Membuka akses penuh tanpa batas ke seluruh materi dan latihan evaluasi persiapan kedinasan."}
                    </p>

                    <ul className="mt-4 space-y-2 border-t border-slate-200/80 pt-4 text-xs font-semibold text-slate-700">
                      <li className="flex items-center gap-2">
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-black text-emerald-800">
                          ✓
                        </span>
                        <span>Buka seluruh bab Modul Materi PDF</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-black text-emerald-800">
                          ✓
                        </span>
                        <span>Buka seluruh soal &amp; pembahasan CAT</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-black text-emerald-800">
                          ✓
                        </span>
                        <span>Cetak ID Card Resmi Member Pro (PDF)</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-black text-emerald-800">
                          ✓
                        </span>
                        <span>Konsultasi langsung dengan Mentor</span>
                      </li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={Boolean(waitingOrder)}
                    onClick={() => openCheckoutModal(p)}
                    className="mt-6 h-11 w-full cursor-pointer rounded-xl bg-[#f04e18] px-5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#d94110] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {waitingOrder
                      ? "Menunggu Verifikasi Pesanan"
                      : isPremium
                        ? "Pilih untuk Perpanjang Pro"
                        : "Pilih & Bayar Paket Ini"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ==================== MODAL INSTRUKSI REKENING/QRIS & UPLOAD BUKTI BAYAR ==================== */}
      {selectedPlan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pembayaran paket ${selectedPlan.name}`}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-extrabold text-[#0c4f82] uppercase">
                  Pembayaran Manual &amp; Konfirmasi Bukti
                </span>
                <h2 className="mt-1.5 text-lg font-extrabold text-slate-900">
                  {selectedPlan.name} ({selectedPlan.durationDays} Hari)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                ✕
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

              {/* Nominal Tagihan Pas */}
              <div className="flex items-center justify-between rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-3">
                <div>
                  <p className="text-[11px] font-bold text-slate-500 uppercase">
                    Nominal Pembayaran
                  </p>
                  <p className="mt-0.5 text-xl font-black text-[#072c4d]">
                    {formatRupiah(selectedPlan.price)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText("nominal", String(selectedPlan.price))
                  }
                  className="cursor-pointer rounded-xl border border-[#072c4d] bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#072c4d] hover:bg-sky-50"
                >
                  {copiedKey === "nominal" ? "✓ Tersalin" : "Salin Angka"}
                </button>
              </div>

              {/* Langkah 1: Pilih Metode Rekening / QRIS Buatan Admin */}
              <div>
                <p className="font-extrabold text-slate-800">
                  1. Pilih Rekening Tujuan / QRIS
                </p>
                {methods.length === 0 ? (
                  <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
                    Admin belum menambahkan nomor rekening atau QRIS aktif. Silakan tanyakan rekening tujuan melalui menu{" "}
                    <Link href="/dashboard/chat" className="font-bold underline">
                      Konsultasi ke Mentor
                    </Link>
                    .
                  </div>
                ) : (
                  <>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {methods.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedMethodId(m.id)}
                          className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                            activeMethod?.id === m.id
                              ? "border-[#072c4d] bg-[#072c4d] text-white"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          {m.name}
                        </button>
                      ))}
                    </div>

                    {activeMethod && (
                      <div className="mt-3 space-y-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                        {activeMethod.accountNumber && (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-[10px] font-bold text-slate-500 uppercase">
                                Nomor Rekening / Tujuan ({activeMethod.name})
                              </p>
                              <p className="mt-0.5 font-mono text-base font-black text-slate-900">
                                {activeMethod.accountNumber}
                              </p>
                              {activeMethod.accountName && (
                                <p className="text-xs font-semibold text-slate-600">
                                  a.n. {activeMethod.accountName}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyText(
                                  "rekening",
                                  activeMethod.accountNumber,
                                )
                              }
                              className="cursor-pointer rounded-xl bg-[#072c4d] px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#04182b]"
                            >
                              {copiedKey === "rekening"
                                ? "✓ Tersalin"
                                : "Salin No. Rek"}
                            </button>
                          </div>
                        )}

                        {activeMethod.qrisImageUrl && (
                          <div className="text-center">
                            <p className="text-[11px] font-extrabold text-[#072c4d]">
                              Scan Barcode QRIS Resmi{" "}
                              {activeMethod.accountName
                                ? `(${activeMethod.accountName})`
                                : ""}
                            </p>
                            <img
                              src={activeMethod.qrisImageUrl}
                              alt={`QRIS ${activeMethod.name}`}
                              className="mx-auto mt-2 max-h-60 w-auto rounded-2xl border border-slate-200 bg-white object-contain p-2 shadow-2xs"
                            />
                          </div>
                        )}

                        {activeMethod.instructions && (
                          <p className="border-t border-slate-200 pt-2.5 text-[11px] leading-relaxed text-slate-600">
                            {activeMethod.instructions}
                          </p>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Langkah 2: Upload Foto Bukti Bayar */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="font-extrabold text-slate-800">
                  2. Unggah Bukti Pembayaran <span className="text-red-600">*</span>
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Bukti transfer ini otomatis tercatat di Riwayat Invoice Anda sekaligus terkirim ke ruang Chat Admin untuk diverifikasi.
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <label className="inline-flex h-10 cursor-pointer items-center rounded-xl bg-[#072c4d] px-4 text-xs font-extrabold text-white hover:bg-[#04182b]">
                    <span>
                      {uploadingProof
                        ? "Mengunggah Bukti..."
                        : proofUrl
                          ? "Ganti Foto Bukti"
                          : "Pilih Foto / Screenshot Struk"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingProof}
                      onChange={handleUploadProofFile}
                      className="hidden"
                    />
                  </label>

                  {proofUrl && (
                    <span className="text-[11px] font-extrabold text-emerald-700">
                      ✓ Foto bukti siap dikirim
                    </span>
                  )}
                </div>

                {proofUrl && (
                  <img
                    src={proofUrl}
                    alt="Pratinjau bukti bayar"
                    className="mt-3 max-h-44 w-auto rounded-xl border border-slate-200 object-contain p-1"
                  />
                )}

                <div className="mt-3">
                  <label
                    htmlFor="user-sender-note"
                    className="block text-[11px] font-bold text-slate-700"
                  >
                    Nama Rekening Pengirim / Catatan (Opsional)
                  </label>
                  <input
                    id="user-sender-note"
                    type="text"
                    value={userNote}
                    onChange={(e) => setUserNote(e.target.value)}
                    placeholder="Contoh: Transfer dari BRI a.n. Siti Aisyah"
                    className="mt-1 h-9 w-full rounded-xl border border-slate-300 px-3 text-xs font-medium text-slate-900 focus:border-[#072c4d] focus:outline-none"
                  />
                </div>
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
                  disabled={uploadingProof || methods.length === 0}
                  className="h-10 cursor-pointer rounded-xl bg-[#f04e18] px-5 font-extrabold text-white shadow-sm hover:bg-[#d94110] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Kirim Bukti Pembayaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

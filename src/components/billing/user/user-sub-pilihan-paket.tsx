"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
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
  plans,
  methods,
  activeOngoingOrder,
  onCheckoutOrder,
}: {
  isPremium: boolean;
  isLifetimePro?: boolean;
  plans: AdminPlanItem[];
  methods: AdminPaymentMethodItem[];
  activeOngoingOrder: AdminOrderItem | null;
  onCheckoutOrder: (payload: {
    planId: string;
    paymentMethodId: string;
    idempotencyKey: string;
  }) => Promise<boolean>;
}) {
  const [selectedPlan, setSelectedPlan] = useState<AdminPlanItem | null>(null);
  const [selectedMethodId, setSelectedMethodId] = useState<string>(
    methods[0]?.id ?? "",
  );
  const [formError, setFormError] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    createClientIdempotencyKey(),
  );

  const activeMethod =
    methods.find((m) => m.id === selectedMethodId) ?? methods[0] ?? null;

  function openCheckoutModal(plan: AdminPlanItem) {
    setSelectedPlan(plan);
    setSelectedMethodId(methods[0]?.id ?? "");
    setFormError("");
    setIdempotencyKey(createClientIdempotencyKey());
  }

  async function handleSubmitCheckout(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedPlan) return;

    if (!activeMethod) {
      setFormError(
        "Admin belum mengatur metode rekening/QRIS aktif. Silakan hubungi Admin.",
      );
      return;
    }

    const ok = await onCheckoutOrder({
      planId: selectedPlan.id,
      paymentMethodId: activeMethod.id,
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
      {/* Banner Info Jika Peserta Memiliki Pesanan Aktif (Proses Pembayaran / Menunggu Accept) */}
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
              <strong>Pesanan &amp; Invoice</strong> untuk melihat batas waktu pembayaran atau status verifikasinya.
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
              Pilihan Paket Langganan Pro
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              {isPremium
                ? "Anda sudah berstatus Member Pro. Checkout paket baru akan otomatis menambahkan masa aktif setelah tanggal berakhir paket Anda saat ini."
                : "Pilih paket Pro sesuai target belajar Anda, lakukan checkout, lalu selesaikan pembayaran dalam batas waktu 24 jam."}
            </p>
          </div>

          <Link
            href="/dashboard/billing/invoice"
            className="inline-flex h-9 items-center rounded-xl border border-[#072c4d] bg-white px-3.5 text-xs font-extrabold text-[#072c4d] transition hover:bg-sky-50"
          >
            Lihat Pesanan &amp; Invoice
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
              const isFeatured = p.isPopular;
              return (
                <div
                  key={p.id}
                  className={`relative flex flex-col justify-between overflow-hidden rounded-3xl border p-6 transition ${
                    isFeatured
                      ? "border-2 border-[#C89B3C] bg-[linear-gradient(145deg,#FFFDF4_0%,#FCE7A2_45%,#DFB448_100%)] shadow-[0_18px_42px_-14px_rgba(215,174,70,0.4)]"
                      : "border-slate-200 bg-white shadow-2xs"
                  }`}
                >
                  {/* Pita Sudut MOST POPULAR */}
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

                  <div>
                    <div className="flex items-center justify-between gap-2 pr-14">
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
                          isFeatured
                            ? "bg-[#04182b] text-[#F3D77D]"
                            : "bg-[#072c4d] text-white"
                        }`}
                      >
                        {isLifetimeDuration(p.durationDays)
                          ? "Lifetime Access"
                          : `Masa Aktif ${p.durationDays} Hari`}
                      </span>
                    </div>

                    <h2 className="mt-4 text-lg font-extrabold text-[#04182b]">
                      {p.name}
                    </h2>
                    <p
                      className={`mt-1.5 text-3xl font-black ${
                        isFeatured ? "text-[#04182b]" : "text-[#072c4d]"
                      }`}
                    >
                      {formatRupiah(p.price)}
                    </p>

                    <p
                      className={`mt-3 text-xs leading-relaxed ${
                        isFeatured
                          ? "font-medium text-[#04182b]/85"
                          : "text-slate-600"
                      }`}
                    >
                      {p.description ||
                        "Membuka akses penuh tanpa batas ke seluruh materi dan latihan evaluasi persiapan kedinasan."}
                    </p>

                    <ul
                      className={`mt-4 space-y-2 border-t pt-4 text-xs font-semibold ${
                        isFeatured
                          ? "border-[#04182b]/15 text-[#04182b]"
                          : "border-slate-200/80 text-slate-700"
                      }`}
                    >
                      <li className="flex items-center gap-2">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                            isFeatured
                              ? "bg-[#04182b] text-[#F3D77D]"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          ✓
                        </span>
                        <span>Buka seluruh bab Modul Materi PDF</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                            isFeatured
                              ? "bg-[#04182b] text-[#F3D77D]"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          ✓
                        </span>
                        <span>Buka seluruh soal &amp; pembahasan CAT</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                            isFeatured
                              ? "bg-[#04182b] text-[#F3D77D]"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          ✓
                        </span>
                        <span>Cetak ID Card Resmi Member Pro (PDF)</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                            isFeatured
                              ? "bg-[#04182b] text-[#F3D77D]"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          ✓
                        </span>
                        <span>Akses penuh ruang Konsultasi Mentor</span>
                      </li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={Boolean(activeOngoingOrder) || isLifetimePro}
                    onClick={() => openCheckoutModal(p)}
                    className={`mt-6 h-11 w-full cursor-pointer rounded-xl px-5 text-xs font-extrabold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      isFeatured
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
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ==================== MODAL CHECKOUT RINGKAS GAYA SHOPEE (TANPA UPLOAD DI SINI) ==================== */}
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
                  Konfirmasi Checkout
                </span>
                <h2 className="mt-1.5 text-lg font-extrabold text-slate-900">
                  {selectedPlan.name}
                </h2>
                <p className="text-xs font-semibold text-slate-500">
                  Durasi Masa Aktif: {formatPlanDurationLabel(selectedPlan.durationDays)}
                </p>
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
                          className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3.5 py-3 text-left transition ${
                            active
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
                            className={`h-4 w-4 rounded-full border-2 ${
                              active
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
                Batas waktu pembayaran adalah <strong>24 jam</strong> sejak checkout. Nomor rekening / barcode QRIS akan muncul di tab{" "}
                <strong>Proses Pembayaran</strong>, dan bukti bayar cukup dikirim lewat ruang <strong>Chat Admin</strong>.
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
    </div>
  );
}

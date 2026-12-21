"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  createClientIdempotencyKey,
  formatBillingDateOnly,
  formatBillingDateTime,
  formatPlanDurationLabel,
  formatRupiah,
  isLifetimeDuration,
  preventEnterSubmitOnInputs,
  type AdminPlanItem,
  type ParticipantOptionItem,
} from "@/components/billing/billing-types";

export function SubBeriPaket({
  plans,
  participants,
  onGrantPlan,
  onSwitchToCreatePlan,
}: {
  plans: AdminPlanItem[];
  participants: ParticipantOptionItem[];
  onGrantPlan: (payload: {
    targetUserId: string;
    planId: string;
    generateInvoice: boolean;
    adminNote: string;
    idempotencyKey: string;
    confirmExtension: boolean;
  }) => Promise<boolean>;
  onSwitchToCreatePlan: () => void;
}) {
  const [searchParticipant, setSearchParticipant] = useState("");
  const [selectedUserId, setSelectedUserId] = useState(
    participants[0]?.id ?? "",
  );
  const [selectedPlanId, setSelectedPlanId] = useState(plans[0]?.id ?? "");
  const [generateInvoice, setGenerateInvoice] = useState(false);
  const [adminNote, setAdminNote] = useState("");
  const [confirmExtension, setConfirmExtension] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    createClientIdempotencyKey(),
  );
  const [submittingLocal, setSubmittingLocal] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const filteredParticipants = useMemo(() => {
    const q = searchParticipant.trim().toLowerCase();
    if (!q) return participants;
    return participants.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        (p.whatsapp ?? "").toLowerCase().includes(q),
    );
  }, [participants, searchParticipant]);

  const selectedParticipant = useMemo(
    () => participants.find((p) => p.id === selectedUserId) ?? null,
    [participants, selectedUserId],
  );

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) ?? null,
    [plans, selectedPlanId],
  );

  // Setiap kali peserta atau paket yang dipilih berubah, reset konfirmasi & buat idempotencyKey baru
  useEffect(() => {
    setConfirmExtension(false);
    setErrorMsg("");
    setIdempotencyKey(createClientIdempotencyKey());
  }, [selectedUserId, selectedPlanId]);

  const hasWaitingOrder = Boolean(selectedParticipant?.waitingOrderInvoiceNo);
  const alreadyLifetime = Boolean(selectedParticipant?.activeIsLifetime);
  const needsExtensionCheck = Boolean(
    selectedParticipant?.isPremium &&
      selectedPlan?.coversAll !== false &&
      !hasWaitingOrder &&
      !alreadyLifetime,
  );
  const isSubmitBlocked =
    submittingLocal ||
    hasWaitingOrder ||
    alreadyLifetime ||
    (needsExtensionCheck && !confirmExtension);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingLocal) return;
    setErrorMsg("");

    if (!selectedUserId) {
      setErrorMsg("Silakan pilih peserta tujuan terlebih dahulu.");
      return;
    }
    if (!selectedPlanId) {
      setErrorMsg("Silakan pilih paket langganan terlebih dahulu.");
      return;
    }
    if (hasWaitingOrder) {
      setErrorMsg(
        `Peserta ini memiliki bukti bayar #${selectedParticipant?.waitingOrderInvoiceNo} yang menunggu di-Accept.`,
      );
      return;
    }
    if (needsExtensionCheck && !confirmExtension) {
      setErrorMsg(
        "Harap centang kotak konfirmasi perpanjangan terlebih dahulu.",
      );
      return;
    }

    setSubmittingLocal(true);
    try {
      const ok = await onGrantPlan({
        targetUserId: selectedUserId,
        planId: selectedPlanId,
        generateInvoice,
        adminNote: adminNote.trim(),
        idempotencyKey,
        confirmExtension,
      });

      if (ok) {
        setAdminNote("");
        setConfirmExtension(false);
      }
      // Setelah selesai (sukses maupun ditolak validasi), buat idempotencyKey baru untuk sesi berikutnya
      setIdempotencyKey(createClientIdempotencyKey());
    } finally {
      setSubmittingLocal(false);
    }
  }

  return (
    <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
      <div className="border-b border-slate-200 pb-5">
        <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
          Berikan Paket Langsung ke Peserta
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Dilengkapi proteksi Idempotency Key, Cooldown anti-dobel 5 menit, dan konfirmasi perpanjangan sadar agar paket tidak pernah terkirim dua kali secara tidak sengaja.
        </p>
      </div>

      {plans.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-200 py-12 text-center">
          <p className="text-sm font-bold text-slate-700">
            Anda belum memiliki daftar Paket Langganan.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Buat minimal 1 paket di menu Paket Langganan terlebih dahulu agar dapat dipilih di sini.
          </p>
          <button
            type="button"
            onClick={onSwitchToCreatePlan}
            className="mt-4 h-10 cursor-pointer rounded-full bg-[#072c4d] px-5 text-xs font-extrabold text-white"
          >
            Buka Menu Paket Langganan
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          onKeyDown={preventEnterSubmitOnInputs}
          className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          {/* Kolom Kiri: Pilih Peserta & Pilih Paket */}
          <div className="space-y-5 lg:col-span-7">
            {errorMsg && (
              <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-800">
                {errorMsg}
              </div>
            )}

            {/* 1. Pilih Peserta */}
            <div>
              <label
                htmlFor="grant-search-user"
                className="block text-xs font-extrabold text-slate-800"
              >
                1. Cari &amp; Pilih Akun Peserta{" "}
                <span className="text-red-600">*</span>
              </label>
              <input
                id="grant-search-user"
                type="search"
                value={searchParticipant}
                onChange={(e) => setSearchParticipant(e.target.value)}
                placeholder="Ketik nama, email, atau nomor WhatsApp peserta..."
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-medium text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
              />

              <select
                aria-label="Daftar peserta tujuan"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="mt-2 h-11 w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-900 focus:border-[#072c4d] focus:outline-none"
              >
                {filteredParticipants.length === 0 ? (
                  <option value="">Tidak ada peserta yang cocok</option>
                ) : (
                  filteredParticipants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name || "Tanpa Nama"} ({p.email}){" "}
                      {p.waitingOrderInvoiceNo
                        ? `• [MENUNGGU ACCEPT #${p.waitingOrderInvoiceNo}]`
                        : p.isPremium
                          ? "• [PRO AKTIF]"
                          : "• [FREE]"}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Peringatan Keras Jika Peserta Punya Bukti Bayar Menggantung */}
            {hasWaitingOrder && selectedParticipant && (
              <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-xs text-red-900">
                <p className="font-extrabold">
                  Pemberian Langsung Dikunci — Ada Bukti Bayar Mengantre!
                </p>
                <p className="mt-1 leading-relaxed">
                  Peserta ini sedang memiliki bukti pembayaran{" "}
                  <strong>#{selectedParticipant.waitingOrderInvoiceNo}</strong>{" "}
                  yang menunggu diverifikasi. Silakan proses melalui menu{" "}
                  <Link
                    href="/dashboard/billing"
                    className="font-extrabold underline"
                  >
                    Verifikasi &amp; Invoice
                  </Link>{" "}
                  agar tidak terjadi aktivasi ganda.
                </p>
              </div>
            )}

            {/* 2. Pilih Paket Langganan Buatan Admin */}
            <div>
              <p className="text-xs font-extrabold text-slate-800">
                2. Pilih Paket Langganan Buatan Admin{" "}
                <span className="text-red-600">*</span>
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {plans.map((plan) => {
                  const selected = plan.id === selectedPlanId;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`cursor-pointer rounded-2xl border p-3.5 text-left transition ${
                        selected
                          ? "border-[#072c4d] bg-sky-50/70 ring-2 ring-[#072c4d]/15"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-900">
                          {plan.name}
                        </span>
                        <span className="rounded-md bg-[#072c4d] px-2 py-0.5 text-[10px] font-extrabold text-white">
                          {formatPlanDurationLabel(plan.durationDays)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-black text-[#9A701C]">
                        {formatRupiah(plan.price)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Opsi Cetak Invoice atau Tidak */}
            <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={generateInvoice}
                  onChange={(e) => setGenerateInvoice(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#072c4d]"
                />
                <div className="text-xs">
                  <p className="font-extrabold text-[#072c4d]">
                    Terbitkan Invoice Resmi &amp; Kirim ke Chat Peserta
                  </p>
                  <p className="mt-0.5 leading-relaxed text-slate-600">
                    {generateInvoice
                      ? "Dicentang: Sistem akan menerbitkan nomor Invoice LUNAS resmi di riwayat Billing dan mengirimkannya otomatis ke ruang Chat peserta."
                      : "Tidak dicentang: Paket Pro langsung aktif seketika di akun peserta tanpa menerbitkan Invoice maupun notifikasi tagihan."}
                  </p>
                </div>
              </label>

              {generateInvoice && (
                <div className="mt-3 border-t border-sky-200/80 pt-3">
                  <label
                    htmlFor="admin-grant-note"
                    className="block text-[11px] font-bold text-slate-700"
                  >
                    Catatan pada Invoice (Opsional)
                  </label>
                  <input
                    id="admin-grant-note"
                    type="text"
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder="Contoh: Aktivasi Beasiswa / Konfirmasi Manual Admin"
                    className="mt-1 h-9 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900 focus:border-[#072c4d] focus:outline-none"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Kolom Kanan: Kartu Ringkasan & Konfirmasi Perpanjangan Sadar */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 text-xs">
              <p className="text-[11px] font-extrabold tracking-wider text-slate-500 uppercase">
                Ringkasan &amp; Pengaman Aktivasi
              </p>

              <div className="mt-4 space-y-3 border-t border-slate-200 pt-3.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-slate-500">Peserta Tujuan</span>
                  <span className="text-right font-extrabold text-slate-900">
                    {selectedParticipant
                      ? `${selectedParticipant.name || "Peserta"} (${selectedParticipant.email})`
                      : "-"}
                  </span>
                </div>

                {alreadyLifetime && selectedParticipant && (
                  <div className="space-y-1.5 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-emerald-950">
                    <p className="font-extrabold text-emerald-900">
                      Akun Sudah Berstatus Lifetime Access
                    </p>
                    <p className="text-[11px] leading-relaxed text-emerald-900/90">
                      Peserta ini sudah aktif paket{" "}
                      <strong>
                        {selectedParticipant.activePlanName || "Lifetime Access"}
                      </strong>{" "}
                      (Lifetime Access), sehingga pemberian paket tambahan dikunci otomatis agar tidak terjadi duplikasi.
                    </p>
                  </div>
                )}

                {/* Kotak Konfirmasi Sadar Jika Peserta Sudah Pro Aktif */}
                {needsExtensionCheck && selectedParticipant && (
                  <div className="space-y-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-amber-950">
                    <p className="font-extrabold text-amber-900">
                      Perhatian: Akun Ini Sudah Berstatus PRO AKTIF
                    </p>
                    <ul className="space-y-1 text-[11px] leading-relaxed text-amber-900/90">
                      <li>
                        • Paket Saat Ini:{" "}
                        <strong>
                          {selectedParticipant.activePlanName || "Pro"}
                        </strong>
                      </li>
                      <li>
                        • Berakhir Pada:{" "}
                        <strong>
                          {formatBillingDateOnly(
                            selectedParticipant.activeEndsAtIso,
                          )}
                        </strong>
                      </li>
                      {selectedParticipant.lastGrantedByName && (
                        <li>
                          • Diaktifkan Oleh:{" "}
                          <strong>
                            {selectedParticipant.lastGrantedByName}
                          </strong>{" "}
                          ({formatBillingDateTime(selectedParticipant.lastGrantedAtIso)})
                        </li>
                      )}
                    </ul>

                    <label className="mt-2 flex cursor-pointer items-start gap-2 rounded-lg border border-amber-300/80 bg-white p-2.5">
                      <input
                        type="checkbox"
                        checked={confirmExtension}
                        onChange={(e) => setConfirmExtension(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#B88928]"
                      />
                      <span className="text-[11px] leading-snug font-bold text-slate-800">
                        Ya, ini benar tambahan/perpanjangan paket resmi (bukan input ganda).
                      </span>
                    </label>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Paket Dipilih</span>
                  <span className="font-extrabold text-[#072c4d]">
                    {selectedPlan ? selectedPlan.name : "-"}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Tambahan Masa Aktif</span>
                  <span className="font-extrabold text-emerald-700">
                    {selectedPlan
                      ? isLifetimeDuration(selectedPlan.durationDays)
                        ? "Lifetime Access"
                        : `+${selectedPlan.durationDays} Hari`
                      : "-"}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Cetak &amp; Kirim Invoice</span>
                  <span className="font-extrabold text-slate-900">
                    {generateInvoice
                      ? "Ya (Terbit PDF & Masuk Chat)"
                      : "Tidak (Langsung Aktif Saja)"}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitBlocked}
                className="mt-6 h-11 w-full cursor-pointer rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-5 text-xs font-extrabold text-[#04182b] shadow-md transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submittingLocal
                  ? "Memproses..."
                  : generateInvoice
                    ? "Aktifkan Paket & Terbitkan Invoice"
                    : "Aktifkan Paket Sekarang"}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

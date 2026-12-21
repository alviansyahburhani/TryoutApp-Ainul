"use client";

import { useState, type FormEvent } from "react";
import { ConfirmActionModal } from "@/components/confirm-action-modal";
import {
  formatPlanDurationLabel,
  formatRupiah,
  isLifetimeDuration,
  LIFETIME_DURATION_DAYS,
  preventEnterSubmitOnInputs,
  type AdminPlanItem,
  type PlanTryoutOptionItem,
} from "@/components/billing/billing-types";

type PlanFormErrors = {
  name?: string;
  price?: string;
  durationDays?: string;
  tryoutIds?: string;
  requirementsText?: string;
};

const SAMPLE_FREE_REQUIREMENTS = [
  "1. Follow akun Instagram resmi @abdi.institute",
  "2. Bagikan poster info Tryout SKD ke minimal 3 grup belajar WA / Telegram",
  "3. Gabungkan bukti screenshot menjadi 1 gambar kolase lalu unggah pada form klaim ini",
].join("\n");

function buildDefaultCardBulletsText(params: {
  coversAll: boolean;
  durationDays: number;
  tryoutCount: number;
}): string {
  const durationLine = isLifetimeDuration(params.durationDays)
    ? "Lifetime Access"
    : `Masa aktif penuh ${Math.max(1, params.durationDays || 30)} hari`;

  if (!params.coversAll) {
    return [
      durationLine,
      params.tryoutCount > 0
        ? `Akses penuh ${params.tryoutCount} Paket Simulasi CAT pilihan`
        : "Akses penuh Paket Simulasi CAT pilihan",
      "Penilaian Passing Grade & pembahasan lengkap",
      "Wajib memenuhi syarat pendaftaran Admin",
    ].join("\n");
  }

  return [
    durationLine,
    "Buka seluruh bab Modul Materi PDF",
    "Buka seluruh soal & pembahasan Simulasi CAT",
    "Cetak ID Card Resmi Member Pro (PDF)",
    "Konsultasi langsung di ruang Chat Mentor & Admin",
  ].join("\n");
}

export function SubKelolaPaket({
  plans,
  tryoutOptions = [],
  onSavePlan,
  onTogglePlan,
  onTogglePopularPlan,
  onDeletePlan,
}: {
  plans: AdminPlanItem[];
  tryoutOptions?: PlanTryoutOptionItem[];
  onSavePlan: (payload: {
    id?: string;
    name: string;
    price: number;
    durationDays: number;
    description: string;
    coversAll: boolean;
    tryoutIds: string[];
    requirementsText: string;
    sortOrder: number;
    isActive: boolean;
  }) => Promise<boolean>;
  onTogglePlan: (planId: string) => Promise<void>;
  onTogglePopularPlan: (planId: string) => Promise<void>;
  onDeletePlan: (planId: string) => Promise<void>;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<AdminPlanItem | null>(null);
  const [confirmDeleteTarget, setConfirmDeleteTarget] =
    useState<AdminPlanItem | null>(null);

  const [coversAll, setCoversAll] = useState(true);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("50000");
  const [durationDays, setDurationDays] = useState("30");
  const [description, setDescription] = useState("");
  const [selectedTryoutIds, setSelectedTryoutIds] = useState<string[]>([]);
  const [requirementsText, setRequirementsText] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<PlanFormErrors>({});

  function openCreateModal(mode: "pro" | "free" = "pro") {
    const isProMode = mode === "pro";
    const defaultDays = isProMode ? 30 : 7;
    const defaultSelectedTryouts =
      !isProMode && tryoutOptions[0] ? [tryoutOptions[0].id] : [];
    setEditingPlan(null);
    setCoversAll(isProMode);
    setName(isProMode ? "" : "Akses Tryout SKD Gratis");
    setPrice(isProMode ? "50000" : "0");
    setDurationDays(String(defaultDays));
    setDescription(
      buildDefaultCardBulletsText({
        coversAll: isProMode,
        durationDays: defaultDays,
        tryoutCount: defaultSelectedTryouts.length,
      }),
    );
    setSelectedTryoutIds(defaultSelectedTryouts);
    setRequirementsText(isProMode ? "" : SAMPLE_FREE_REQUIREMENTS);
    setSortOrder(String(plans.length + 1));
    setIsActive(true);
    setErrors({});
    setModalOpen(true);
  }

  function openEditModal(p: AdminPlanItem) {
    setEditingPlan(p);
    setCoversAll(p.coversAll);
    setName(p.name);
    setPrice(String(p.coversAll ? p.price : 0));
    setDurationDays(String(p.durationDays));
    setDescription(p.description);
    setSelectedTryoutIds(p.tryoutIds);
    setRequirementsText(p.requirementsText);
    setSortOrder(String(p.sortOrder));
    setIsActive(p.isActive);
    setErrors({});
    setModalOpen(true);
  }

  function switchPlanType(nextCoversAll: boolean) {
    setCoversAll(nextCoversAll);
    setErrors({});
    if (!nextCoversAll) {
      setPrice("0");
      if (
        Number(durationDays) !== LIFETIME_DURATION_DAYS &&
        Number(durationDays) > 30
      ) {
        setDurationDays("7");
      }
      if (!requirementsText.trim()) {
        setRequirementsText(SAMPLE_FREE_REQUIREMENTS);
      }
    } else if (Number(price) <= 0) {
      setPrice("50000");
    }
  }

  function toggleTryoutSelection(tryoutId: string) {
    setSelectedTryoutIds((prev) =>
      prev.includes(tryoutId)
        ? prev.filter((id) => id !== tryoutId)
        : [...prev, tryoutId],
    );
    if (errors.tryoutIds) {
      setErrors((prev) => ({ ...prev, tryoutIds: undefined }));
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nextErrors: PlanFormErrors = {};
    const parsedPrice = coversAll ? Number(price) : 0;
    const parsedDays = Number(durationDays);

    if (name.trim().length < 3) {
      nextErrors.name =
        "Nama paket minimal 3 karakter (contoh: Paket Fokus SKD 30 Hari).";
    }
    if (coversAll && (Number.isNaN(parsedPrice) || parsedPrice <= 0)) {
      nextErrors.price =
        "Paket Pro Berbayar wajib memiliki harga di atas Rp 0.";
    }
    if (
      Number.isNaN(parsedDays) ||
      (parsedDays !== LIFETIME_DURATION_DAYS &&
        (parsedDays < 1 || parsedDays > 3650))
    ) {
      nextErrors.durationDays =
        "Pilih Lifetime Access atau isi durasi antara 1 s/d 3650 hari.";
    }

    if (!coversAll) {
      if (selectedTryoutIds.length === 0) {
        nextErrors.tryoutIds =
          "Centang minimal 1 Paket Simulasi Tryout yang akan dibuka gratis.";
      }
      if (requirementsText.trim().length < 10) {
        nextErrors.requirementsText =
          "Tuliskan syarat klaim minimal 10 karakter agar peserta paham bukti yang harus diunggah.";
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const ok = await onSavePlan({
      id: editingPlan?.id,
      name: name.trim(),
      price: coversAll ? Math.floor(parsedPrice) : 0,
      durationDays: Math.floor(parsedDays),
      description: description.trim(),
      coversAll,
      tryoutIds: coversAll ? [] : selectedTryoutIds,
      requirementsText: coversAll ? "" : requirementsText.trim(),
      sortOrder: Math.floor(Number(sortOrder) || 0),
      isActive,
    });

    if (ok) {
      setModalOpen(false);
    }
  }

  const durationPresets = coversAll ? [7, 30, 90, 365] : [1, 3, 7, 14, 30];

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
              Kelola Paket Langganan &amp; Tryout Gratis
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Atur Paket Pro Penuh (buka semua modul &amp; tryout) maupun Paket
              Tryout Gratis (hanya buka tryout pilihan tanpa membuka
              Modul PDF).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openCreateModal("free")}
              className="h-10 cursor-pointer rounded-full border border-slate-300 bg-slate-100 px-4 text-xs font-extrabold text-slate-800 shadow-2xs transition hover:bg-slate-200"
            >
              + Paket Tryout Gratis (Syarat)
            </button>
            <button
              type="button"
              onClick={() => openCreateModal("pro")}
              className="h-10 cursor-pointer rounded-full bg-[#072c4d] px-5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#04182b]"
            >
              + Tambah Paket Pro
            </button>
          </div>
        </div>

        {plans.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-200 py-14 text-center">
            <p className="text-sm font-bold text-slate-700">
              Belum ada paket yang dibuat.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Tambahkan Paket Pro Berbayar atau Paket Tryout Gratis
              agar tampil di halaman depan &amp; menu paket peserta.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => openCreateModal("pro")}
                className="h-10 cursor-pointer rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-5 text-xs font-extrabold text-[#04182b]"
              >
                + Buat Paket Pro Pertama
              </button>
              <button
                type="button"
                onClick={() => openCreateModal("free")}
                className="h-10 cursor-pointer rounded-full border border-slate-300 bg-slate-100 px-5 text-xs font-extrabold text-slate-800 hover:bg-slate-200"
              >
                + Buat Tryout Gratis
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {plans.map((p) => {
              const isFreeConditional = !p.coversAll;

              return (
                <div
                  key={p.id}
                  className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border p-5 transition ${p.isPopular
                    ? "border-2 border-[#C89B3C] bg-[linear-gradient(155deg,#FFFDF4_0%,#FEF3C7_60%,#FDE68A_100%)] shadow-sm"
                    : isFreeConditional && p.isActive
                      ? "border border-slate-300/45 bg-[linear-gradient(155deg,#1E293B_0%,#334155_54%,#475569_100%)] text-white shadow-sm"
                      : p.isActive
                        ? "border-slate-200 bg-white shadow-2xs"
                        : "border-slate-200 bg-slate-50/80 opacity-85"
                    }`}
                >
                  {p.isPopular && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 right-0 h-24 w-24 overflow-hidden"
                    >
                      <div className="absolute top-[20px] -right-[38px] w-[144px] rotate-45 bg-[#04182b] py-1 text-center text-[8.5px] font-black tracking-[0.12em] text-[#F3D77D] uppercase shadow-sm">
                        MOST POPULAR
                      </div>
                    </div>
                  )}

                  {isFreeConditional && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 right-0 h-24 w-24 overflow-hidden"
                    >
                      <div className="absolute top-[20px] -right-[38px] w-[144px] rotate-45 bg-[linear-gradient(135deg,#F8FAFC_0%,#E2E8F0_55%,#CBD5E1_100%)] py-1 text-center text-[8.5px] font-black tracking-[0.12em] text-[#0F172A] uppercase shadow-sm ring-1 ring-white/80">
                        FREE ACCESS
                      </div>
                    </div>
                  )}

                  <div>
                    <div
                      className={`flex flex-wrap items-start justify-between gap-2 ${p.isPopular || isFreeConditional ? "pr-10" : ""
                        }`}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${p.isActive
                            ? isFreeConditional && p.isActive
                              ? "bg-white/20 text-white ring-1 ring-white/30"
                              : "bg-sky-100 text-[#072c4d]"
                            : "bg-slate-200 text-slate-700"
                            }`}
                        >
                          {p.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                        {isFreeConditional ? (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${p.isActive
                              ? "bg-white/15 text-slate-100 ring-1 ring-white/25"
                              : "bg-slate-200 text-slate-800"
                              }`}
                          >
                            Gratis • {p.tryoutIds.length} Tryout
                          </span>
                        ) : (
                          <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-extrabold text-[#072c4d] uppercase">
                            Pro Full Akses
                          </span>
                        )}
                      </div>

                      <span
                        className={`rounded-lg px-2.5 py-0.5 text-[11px] font-extrabold ${p.isPopular
                          ? "bg-[#04182b] text-[#F3D77D]"
                          : isFreeConditional && p.isActive
                            ? "bg-white/15 text-slate-100"
                            : "bg-sky-50 text-[#0c4f82]"
                          }`}
                      >
                        {formatPlanDurationLabel(p.durationDays)}
                      </span>
                    </div>

                    <h3
                      className={`mt-3 text-base font-extrabold ${isFreeConditional && p.isActive
                        ? "text-white"
                        : "text-slate-900"
                        }`}
                    >
                      {p.name}
                    </h3>
                    <p
                      className={`mt-1 text-2xl font-black ${isFreeConditional
                        ? p.isActive
                          ? "text-slate-50"
                          : "text-slate-700"
                        : "text-[#072c4d]"
                        }`}
                    >
                      {isFreeConditional ? "Rp 0 (Gratis)" : formatRupiah(p.price)}
                    </p>

                    {isFreeConditional ? (
                      <div className="mt-2.5 space-y-2">
                        <div className="flex flex-wrap gap-1">
                          {p.tryoutTitles.length > 0 ? (
                            p.tryoutTitles.slice(0, 3).map((title, idx) => (
                              <span
                                key={idx}
                                className={`max-w-full truncate rounded-md border px-2 py-0.5 text-[10.5px] font-bold ${p.isActive
                                  ? "border-white/20 bg-white/10 text-slate-100"
                                  : "border-slate-200 bg-white text-slate-800"
                                  }`}
                              >
                                {title}
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] font-semibold text-amber-300">
                              Belum ada tryout terhubung
                            </span>
                          )}
                          {p.tryoutTitles.length > 3 && (
                            <span className="rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-extrabold text-slate-100">
                              +{p.tryoutTitles.length - 3} lainnya
                            </span>
                          )}
                        </div>
                        <p
                          className={`line-clamp-2 rounded-xl border px-2.5 py-1.5 text-[11px] leading-relaxed ${p.isActive
                            ? "border-white/15 bg-white/10 text-slate-200"
                            : "border-slate-200/80 bg-slate-50/90 text-slate-600"
                            }`}
                        >
                          <strong
                            className={
                              p.isActive ? "text-white" : "text-slate-800"
                            }
                          >
                            Syarat:
                          </strong>{" "}
                          {p.requirementsText || "-"}
                        </p>
                      </div>
                    ) : (
                      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600">
                        {p.description ||
                          "Membuka akses penuh seluruh bab modul materi PDF, seluruh nomor soal simulasi tryout CAT, & ID Card Member Pro."}
                      </p>
                    )}
                  </div>

                  <div
                    className={`mt-5 border-t pt-3.5 ${isFreeConditional && p.isActive
                      ? "border-white/15"
                      : "border-slate-100"
                      }`}
                  >
                    <div
                      className={`flex items-center justify-between text-[11px] font-semibold ${isFreeConditional && p.isActive
                        ? "text-slate-300"
                        : "text-slate-500"
                        }`}
                    >
                      <span>Dipakai di {p.subscriptionsCount} akses aktif</span>
                      <span>
                        {p.ordersCount}{" "}
                        {isFreeConditional ? "klaim" : "invoice"}
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5">
                      {isFreeConditional ? (
                        <div
                          className={`flex h-8 w-full items-center justify-center rounded-lg border px-3 text-[10.5px] font-extrabold ${p.isActive
                            ? "border-white/20 bg-white/10 text-slate-100"
                            : "border-slate-200 bg-slate-100 text-slate-700"
                            }`}
                        >
                          Modul PDF &amp; Tryout VIP Lain Tetap Terkunci
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onTogglePopularPlan(p.id)}
                          className={`flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 text-[11px] font-extrabold transition ${p.isPopular
                            ? "border-[#04182b] bg-[#04182b] text-[#F3D77D] shadow-2xs hover:bg-[#072c4d]"
                            : "border-[#C89B3C]/80 bg-amber-50/70 text-[#8A6418] hover:bg-[#F3D77D]/40"
                            }`}
                        >
                          <span>{p.isPopular ? "★" : "☆"}</span>
                          <span>
                            {p.isPopular
                              ? "Most Popular Aktif (Klik Lepas)"
                              : "Jadikan Most Popular"}
                          </span>
                        </button>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="h-8 flex-1 cursor-pointer rounded-lg border border-[#072c4d] bg-white px-3 text-[11px] font-extrabold text-[#072c4d] hover:bg-sky-50"
                        >
                          Edit Paket
                        </button>
                        <button
                          type="button"
                          onClick={() => onTogglePlan(p.id)}
                          className="h-8 cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                        >
                          {p.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTarget(p)}
                          className="h-8 cursor-pointer rounded-lg border border-red-200 bg-red-50 px-2.5 text-[11px] font-bold text-red-700 hover:bg-red-100"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Paket */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingPlan ? "Edit Paket" : "Tambah Paket Baru"}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {editingPlan
                    ? "Edit Konfigurasi Paket"
                    : coversAll
                      ? "Buat Paket Langganan Pro Baru"
                      : "Buat Paket Tryout Gratis"}
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {coversAll
                    ? "Membuka seluruh bab Modul PDF, seluruh Tryout CAT, & ID Card Member Pro."
                    : "Hanya membuka Tryout yang dicentang setelah bukti syarat peserta disetujui Admin."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              onKeyDown={preventEnterSubmitOnInputs}
              className="mt-4 space-y-4 text-xs"
            >
              {/* Pilihan Jenis Cakupan Paket (2 Kunci Server) */}
              <div>
                <span className="block font-bold text-slate-700">
                  Jenis Cakupan Paket <span className="text-red-600">*</span>
                </span>
                <div className="mt-1.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => switchPlanType(true)}
                    className={`cursor-pointer rounded-2xl border p-3 text-left transition ${coversAll
                      ? "border-2 border-[#072c4d] bg-sky-50/70 shadow-2xs"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                  >
                    <p className="text-xs font-extrabold text-[#072c4d]">
                      Berbayar
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                      Buka semua Modul PDF, semua Tryout CAT, &amp; ID Card Pro.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => switchPlanType(false)}
                    className={`cursor-pointer rounded-2xl border p-3 text-left transition ${!coversAll
                      ? "border-2 border-[#334155] bg-slate-100 shadow-2xs"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                  >
                    <p className="text-xs font-extrabold text-[#1E293B]">
                      Access Free
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                      Hanya buka Tryout pilihan via upload syarat (PDF terkunci).
                    </p>
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="plan-name-input"
                  className="block font-bold text-slate-700"
                >
                  Nama Paket <span className="text-red-600">*</span>
                </label>
                <input
                  id="plan-name-input"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name)
                      setErrors((p) => ({ ...p, name: undefined }));
                  }}
                  placeholder={
                    coversAll
                      ? "Contoh: Paket Fokus SKD 30 Hari"
                      : "Contoh: Tryout Akbar SKD Gratis (Batch 1)"
                  }
                  className={`mt-1.5 h-10 w-full rounded-xl border px-3.5 font-semibold text-slate-900 focus:outline-none ${errors.name
                    ? "border-red-500 bg-red-50/40"
                    : "border-slate-300 focus:border-[#072c4d]"
                    }`}
                />
                {errors.name && (
                  <p className="mt-1 text-[11px] font-bold text-red-600">
                    {errors.name}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="plan-price-input"
                    className="block font-bold text-slate-700"
                  >
                    Nominal Harga (Rp) <span className="text-red-600">*</span>
                  </label>
                  {coversAll ? (
                    <>
                      <input
                        id="plan-price-input"
                        type="number"
                        min={1000}
                        step={1000}
                        value={price}
                        onChange={(e) => {
                          setPrice(e.target.value);
                          if (errors.price)
                            setErrors((p) => ({ ...p, price: undefined }));
                        }}
                        className={`mt-1.5 h-10 w-full rounded-xl border px-3.5 font-extrabold text-slate-900 focus:outline-none ${errors.price
                          ? "border-red-500 bg-red-50/40"
                          : "border-slate-300 focus:border-[#072c4d]"
                          }`}
                      />
                      <p className="mt-1 text-[11px] text-slate-500">
                        Pratinjau:{" "}
                        <strong>{formatRupiah(Number(price) || 0)}</strong>
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="mt-1.5 flex h-10 w-full items-center justify-between rounded-xl border border-slate-300 bg-slate-100 px-3.5 font-extrabold text-slate-800">
                        <span>Rp 0 (Gratis)</span>
                        <span className="rounded bg-[#1E293B] px-1.5 py-0.5 text-[9px] text-white uppercase">
                          Tanpa Rekening
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        Tidak menambah kode unik &amp; tidak masuk omzet.
                      </p>
                    </>
                  )}
                  {errors.price && (
                    <p className="mt-1 text-[11px] font-bold text-red-600">
                      {errors.price}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="plan-days-input"
                    className="block font-bold text-slate-700"
                  >
                    Durasi Masa Aktif <span className="text-red-600">*</span>
                  </label>
                  {Number(durationDays) === LIFETIME_DURATION_DAYS ? (
                    <div className="mt-1.5 flex h-10 w-full items-center justify-between rounded-xl border border-[#072c4d] bg-sky-50/80 px-3.5 font-extrabold text-[#072c4d]">
                      <span>Lifetime Access</span>
                      <span className="rounded bg-[#072c4d] px-1.5 py-0.5 text-[9px] text-white uppercase">
                        Aktif Selamanya
                      </span>
                    </div>
                  ) : (
                    <input
                      id="plan-days-input"
                      type="number"
                      min={1}
                      max={3650}
                      value={durationDays}
                      onChange={(e) => {
                        setDurationDays(e.target.value);
                        if (errors.durationDays)
                          setErrors((p) => ({ ...p, durationDays: undefined }));
                      }}
                      className={`mt-1.5 h-10 w-full rounded-xl border px-3.5 font-extrabold text-slate-900 focus:outline-none ${errors.durationDays
                        ? "border-red-500 bg-red-50/40"
                        : "border-slate-300 focus:border-[#072c4d]"
                        }`}
                    />
                  )}
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {durationPresets.map((d) => {
                      const active =
                        Number(durationDays) === d &&
                        !isLifetimeDuration(Number(durationDays));
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            setDurationDays(String(d));
                            if (errors.durationDays)
                              setErrors((p) => ({
                                ...p,
                                durationDays: undefined,
                              }));
                          }}
                          className={`cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-bold transition ${active
                            ? "bg-[#072c4d] text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-sky-100 hover:text-[#072c4d]"
                            }`}
                        >
                          {d}h
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        setDurationDays(String(LIFETIME_DURATION_DAYS));
                        if (errors.durationDays)
                          setErrors((p) => ({
                            ...p,
                            durationDays: undefined,
                          }));
                      }}
                      className={`cursor-pointer rounded-md px-2.5 py-0.5 text-[10px] font-extrabold transition ${Number(durationDays) === LIFETIME_DURATION_DAYS
                        ? "bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] text-[#04182b]"
                        : "bg-amber-50 text-amber-900 ring-1 ring-amber-300/70 hover:bg-amber-100"
                        }`}
                    >
                      Lifetime
                    </button>
                  </div>
                  {errors.durationDays && (
                    <p className="mt-1 text-[11px] font-bold text-red-600">
                      {errors.durationDays}
                    </p>
                  )}
                </div>
              </div>

              {/* Khusus Paket Tryout Gratis Bersyarat: Checklist Tryout & Daftar Syarat */}
              {!coversAll && (
                <div className="space-y-3.5 rounded-2xl border border-slate-300 bg-slate-50 p-4">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-900">
                        Pilih Paket Tryout yang Dibuka Gratis (
                        {selectedTryoutIds.length} dipilih){" "}
                        <span className="text-red-600">*</span>
                      </span>
                      {tryoutOptions.length > 1 && (
                        <div className="flex items-center gap-2 text-[11px] font-bold">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTryoutIds(
                                tryoutOptions.map((t) => t.id),
                              );
                              if (errors.tryoutIds)
                                setErrors((p) => ({
                                  ...p,
                                  tryoutIds: undefined,
                                }));
                            }}
                            className="cursor-pointer text-[#0c4f82] hover:underline"
                          >
                            Pilih Semua
                          </button>
                          <span className="text-slate-300">|</span>
                          <button
                            type="button"
                            onClick={() => setSelectedTryoutIds([])}
                            className="cursor-pointer text-slate-600 hover:underline"
                          >
                            Reset
                          </button>
                        </div>
                      )}
                    </div>

                    {tryoutOptions.length === 0 ? (
                      <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] font-semibold text-amber-900">
                        Belum ada Paket Simulasi Tryout di database. Buat paket
                        tryout terlebih dahulu di menu Simulasi Tryout.
                      </p>
                    ) : (
                      <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2">
                        {tryoutOptions.map((t) => {
                          const checked = selectedTryoutIds.includes(t.id);
                          return (
                            <label
                              key={t.id}
                              className={`flex cursor-pointer items-center justify-between gap-2.5 rounded-lg border px-3 py-2 transition ${checked
                                ? "border-[#334155] bg-slate-100"
                                : "border-slate-100 bg-white hover:bg-slate-50"
                                }`}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleTryoutSelection(t.id)}
                                  className="h-4 w-4 shrink-0 accent-[#1E293B]"
                                />
                                <div className="min-w-0">
                                  <p className="truncate font-bold text-slate-900">
                                    {t.title}
                                  </p>
                                  <p className="text-[10.5px] text-slate-500">
                                    {t.category} • {t.questionCount} Soal
                                  </p>
                                </div>
                              </div>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold uppercase ${t.isPublished
                                  ? "bg-slate-200 text-slate-800"
                                  : "bg-amber-100 text-amber-800"
                                  }`}
                              >
                                {t.isPublished ? "Published" : "Draft"}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                    <p className="mt-1 text-[11px] text-slate-600">
                      Modul Materi PDF &amp; Tryout lain yang tidak dicentang
                      tetap terkunci 100%.
                    </p>
                    {errors.tryoutIds && (
                      <p className="mt-1 text-[11px] font-bold text-red-600">
                        {errors.tryoutIds}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="plan-requirements-input"
                        className="font-extrabold text-slate-900"
                      >
                        Daftar Persyaratan Klaim Peserta{" "}
                        <span className="text-red-600">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setRequirementsText(SAMPLE_FREE_REQUIREMENTS);
                          if (errors.requirementsText)
                            setErrors((p) => ({
                              ...p,
                              requirementsText: undefined,
                            }));
                        }}
                        className="cursor-pointer text-[11px] font-bold text-[#0c4f82] hover:underline"
                      >
                        Isi Contoh Syarat
                      </button>
                    </div>
                    <textarea
                      id="plan-requirements-input"
                      rows={4}
                      value={requirementsText}
                      onChange={(e) => {
                        setRequirementsText(e.target.value);
                        if (errors.requirementsText)
                          setErrors((p) => ({
                            ...p,
                            requirementsText: undefined,
                          }));
                      }}
                      placeholder="Tuliskan langkah-langkah syarat yang wajib dipenuhi peserta sebelum mengunggah bukti screenshot..."
                      className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 font-medium text-slate-900 focus:outline-none ${errors.requirementsText
                        ? "border-red-500 bg-red-50/40"
                        : "border-slate-300 focus:border-[#072c4d]"
                        }`}
                    />
                    {errors.requirementsText && (
                      <p className="mt-1 text-[11px] font-bold text-red-600">
                        {errors.requirementsText}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="plan-desc-input"
                    className="block font-bold text-slate-700"
                  >
                    Daftar Poin Fitur / Ketentuan di Kartu Paket (1 Baris = 1
                    Poin)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDescription(
                        buildDefaultCardBulletsText({
                          coversAll,
                          durationDays: Number(durationDays) || (coversAll ? 30 : 7),
                          tryoutCount: selectedTryoutIds.length,
                        }),
                      )
                    }
                    className="cursor-pointer text-[11px] font-bold text-[#0c4f82] hover:underline"
                  >
                    Isi Contoh Poin Default
                  </button>
                </div>
                <textarea
                  id="plan-desc-input"
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    coversAll
                      ? "Tulis 1 poin per baris (tekan Enter untuk poin berikutnya):\nMasa aktif penuh 30 hari\nBuka seluruh bab Modul Materi PDF\nBuka seluruh soal & pembahasan Simulasi CAT"
                      : "Tulis 1 poin per baris (tekan Enter untuk poin berikutnya):\nMasa aktif penuh 7 hari\nAkses penuh 1 Paket Simulasi CAT pilihan\nWajib memenuhi syarat pendaftaran Admin"
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 leading-relaxed font-medium text-slate-900 focus:border-[#072c4d] focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Setiap baris (dipisah <strong>Enter</strong>) akan langsung
                  menjadi poin daftar pada kartu paket di{" "}
                  <strong>Landing Page</strong> dan menu{" "}
                  <strong>Pilihan Paket Peserta</strong>.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <label className="flex cursor-pointer items-center gap-2 font-bold text-slate-800">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 accent-[#072c4d]"
                  />
                  <span>Tampilkan paket ini ke halaman depan &amp; Peserta</span>
                </label>

                <div className="flex items-center gap-1.5">
                  <label
                    htmlFor="plan-sort-order"
                    className="text-[11px] font-semibold text-slate-600"
                  >
                    Urutan:
                  </label>
                  <input
                    id="plan-sort-order"
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="h-8 w-16 rounded-lg border border-slate-300 bg-white px-2 text-center font-bold text-slate-900"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-10 cursor-pointer rounded-xl border border-slate-200 px-4 font-bold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={`h-10 cursor-pointer rounded-xl px-5 font-extrabold text-white shadow-sm ${coversAll
                    ? "bg-[#072c4d] hover:bg-[#04182b]"
                    : "bg-[#1E293B] hover:bg-[#0F172A]"
                    }`}
                >
                  Simpan Paket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmActionModal
        open={Boolean(confirmDeleteTarget)}
        title="Hapus Paket Ini?"
        description={
          confirmDeleteTarget ? (
            <>
              Anda yakin ingin menghapus permanen paket{" "}
              <strong>{confirmDeleteTarget.name}</strong> dari database? Akses
              peserta yang sudah berjalan dan seluruh riwayat sebelumnya tetap
              aman.
            </>
          ) : null
        }
        confirmLabel="Ya, Hapus Paket"
        onCancel={() => setConfirmDeleteTarget(null)}
        onConfirm={() => {
          if (!confirmDeleteTarget) return;
          const id = confirmDeleteTarget.id;
          setConfirmDeleteTarget(null);
          void onDeletePlan(id);
        }}
      />
    </div>
  );
}

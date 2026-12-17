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
} from "@/components/billing/billing-types";

type PlanFormErrors = {
  name?: string;
  price?: string;
  durationDays?: string;
};

export function SubKelolaPaket({
  plans,
  onSavePlan,
  onTogglePlan,
  onTogglePopularPlan,
  onDeletePlan,
}: {
  plans: AdminPlanItem[];
  onSavePlan: (payload: {
    id?: string;
    name: string;
    price: number;
    durationDays: number;
    description: string;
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

  const [name, setName] = useState("");
  const [price, setPrice] = useState("50000");
  const [durationDays, setDurationDays] = useState("30");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<PlanFormErrors>({});

  function openCreateModal() {
    setEditingPlan(null);
    setName("");
    setPrice("50000");
    setDurationDays("30");
    setDescription("");
    setSortOrder(String(plans.length + 1));
    setIsActive(true);
    setErrors({});
    setModalOpen(true);
  }

  function openEditModal(p: AdminPlanItem) {
    setEditingPlan(p);
    setName(p.name);
    setPrice(String(p.price));
    setDurationDays(String(p.durationDays));
    setDescription(p.description);
    setSortOrder(String(p.sortOrder));
    setIsActive(p.isActive);
    setErrors({});
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nextErrors: PlanFormErrors = {};
    const parsedPrice = Number(price);
    const parsedDays = Number(durationDays);

    if (name.trim().length < 3) {
      nextErrors.name = "Nama paket minimal 3 karakter (contoh: Paket Pro 30 Hari).";
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      nextErrors.price = "Harga paket wajib berupa angka 0 atau lebih.";
    }
    if (
      Number.isNaN(parsedDays) ||
      (parsedDays !== LIFETIME_DURATION_DAYS &&
        (parsedDays < 1 || parsedDays > 3650))
    ) {
      nextErrors.durationDays =
        "Pilih Lifetime Access atau isi durasi antara 1 s/d 3650 hari.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const ok = await onSavePlan({
      id: editingPlan?.id,
      name: name.trim(),
      price: Math.floor(parsedPrice),
      durationDays: Math.floor(parsedDays),
      description: description.trim(),
      sortOrder: Math.floor(Number(sortOrder) || 0),
      isActive,
    });

    if (ok) {
      setModalOpen(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
              Kelola Paket Langganan Pro
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Paket yang Anda buat di sini otomatis menjadi pilihan pembelian Peserta sekaligus pilihan saat Admin memberikan paket secara langsung.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="h-10 cursor-pointer rounded-full bg-[#072c4d] px-5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#04182b]"
          >
            + Tambah Paket Baru
          </button>
        </div>

        {plans.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-200 py-14 text-center">
            <p className="text-sm font-bold text-slate-700">
              Belum ada paket langganan Pro yang dibuat.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Tambahkan minimal 1 paket (misalnya Paket Intensif 30 Hari) agar peserta dapat berlangganan atau dipilih saat pemberian langsung.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 h-10 cursor-pointer rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-5 text-xs font-extrabold text-[#04182b]"
            >
              + Buat Paket Pertama
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {plans.map((p) => (
              <div
                key={p.id}
                className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border p-5 transition ${
                  p.isPopular
                    ? "border-2 border-[#C89B3C] bg-[linear-gradient(155deg,#FFFDF4_0%,#FEF3C7_60%,#FDE68A_100%)] shadow-sm"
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

                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2 pr-10">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                        p.isActive
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {p.isActive ? "Aktif Ditampilkan" : "Nonaktif / Internal"}
                    </span>
                    <span
                      className={`rounded-lg px-2.5 py-0.5 text-[11px] font-extrabold ${
                        p.isPopular
                          ? "bg-[#04182b] text-[#F3D77D]"
                          : "bg-sky-50 text-[#0c4f82]"
                      }`}
                    >
                      {formatPlanDurationLabel(p.durationDays)}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-extrabold text-slate-900">
                    {p.name}
                  </h3>
                  <p className="mt-1 text-2xl font-black text-[#072c4d]">
                    {formatRupiah(p.price)}
                  </p>

                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600">
                    {p.description ||
                      "Membuka akses penuh seluruh bab modul materi PDF, seluruh nomor soal simulasi tryout CAT, & ID Card Member Pro."}
                  </p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-3.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span>Dipakai di {p.subscriptionsCount} langganan</span>
                    <span>{p.ordersCount} invoice</span>
                  </div>

                  <div className="mt-3 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => onTogglePopularPlan(p.id)}
                      className={`flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 text-[11px] font-extrabold transition ${
                        p.isPopular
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
            ))}
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Paket */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingPlan ? "Edit Paket Langganan" : "Tambah Paket Baru"}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingPlan
                  ? "Edit Paket Langganan"
                  : "Buat Paket Langganan Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              onKeyDown={preventEnterSubmitOnInputs}
              className="mt-4 space-y-4 text-xs"
            >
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
                    if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                  }}
                  placeholder="Contoh: Paket Fokus SKD 30 Hari"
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
                  <input
                    id="plan-price-input"
                    type="number"
                    min={0}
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
                    Pratinjau: <strong>{formatRupiah(Number(price) || 0)}</strong>
                  </p>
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
                        Terkunci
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
                      className={`mt-1.5 h-10 w-full rounded-xl border px-3.5 font-extrabold text-slate-900 focus:outline-none ${
                        errors.durationDays
                          ? "border-red-500 bg-red-50/40"
                          : "border-slate-300 focus:border-[#072c4d]"
                      }`}
                    />
                  )}
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {[7, 30, 90, 365].map((d) => {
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
                          className={`cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                            active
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
                      className={`cursor-pointer rounded-md px-2.5 py-0.5 text-[10px] font-extrabold transition ${
                        Number(durationDays) === LIFETIME_DURATION_DAYS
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

              <div>
                <label
                  htmlFor="plan-desc-input"
                  className="block font-bold text-slate-700"
                >
                  Deskripsi Singkat Paket
                </label>
                <textarea
                  id="plan-desc-input"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Contoh: Membuka seluruh bab modul, semua soal tryout CAT, ID Card Member Pro, dan bimbingan mentor."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-medium text-slate-900 focus:border-[#072c4d] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <label className="flex cursor-pointer items-center gap-2 font-bold text-slate-800">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 accent-[#072c4d]"
                  />
                  <span>Tampilkan paket ini ke daftar pembelian Peserta</span>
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
                  className="h-10 cursor-pointer rounded-xl bg-[#072c4d] px-5 font-extrabold text-white shadow-sm hover:bg-[#04182b]"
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
        title="Hapus Paket Langganan Ini?"
        description={
          confirmDeleteTarget ? (
            <>
              Anda yakin ingin menghapus permanen paket{" "}
              <strong>{confirmDeleteTarget.name}</strong> dari database? Member
              PRO yang sudah membeli paket ini tetap aktif dan seluruh riwayat
              invoice tetap aman.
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

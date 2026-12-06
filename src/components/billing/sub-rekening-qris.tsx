"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { ConfirmActionModal } from "@/components/confirm-action-modal";
import {
  preventEnterSubmitOnInputs,
  type AdminPaymentMethodItem,
} from "@/components/billing/billing-types";

export function SubRekeningQris({
  methods,
  onSaveMethod,
  onToggleMethod,
  onDeleteMethod,
}: {
  methods: AdminPaymentMethodItem[];
  onSaveMethod: (payload: {
    id?: string;
    name: string;
    accountName: string;
    accountNumber: string;
    qrisImageUrl: string;
    instructions: string;
    sortOrder: number;
    isActive: boolean;
  }) => Promise<boolean>;
  onToggleMethod: (methodId: string) => Promise<void>;
  onDeleteMethod: (methodId: string) => Promise<void>;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMethod, setEditingMethod] =
    useState<AdminPaymentMethodItem | null>(null);
  const [confirmDeleteTarget, setConfirmDeleteTarget] =
    useState<AdminPaymentMethodItem | null>(null);

  const [name, setName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [qrisImageUrl, setQrisImageUrl] = useState("");
  const [instructions, setInstructions] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);

  const [uploadingQris, setUploadingQris] = useState(false);
  const [formError, setFormError] = useState("");
  const [previewQrisUrl, setPreviewQrisUrl] = useState<string | null>(null);

  function openCreateModal() {
    setEditingMethod(null);
    setName("");
    setAccountName("");
    setAccountNumber("");
    setQrisImageUrl("");
    setInstructions("");
    setSortOrder(String(methods.length + 1));
    setIsActive(true);
    setFormError("");
    setModalOpen(true);
  }

  function openEditModal(m: AdminPaymentMethodItem) {
    setEditingMethod(m);
    setName(m.name);
    setAccountName(m.accountName);
    setAccountNumber(m.accountNumber);
    setQrisImageUrl(m.qrisImageUrl ?? "");
    setInstructions(m.instructions);
    setSortOrder(String(m.sortOrder));
    setIsActive(m.isActive);
    setFormError("");
    setModalOpen(true);
  }

  async function handleQrisFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError("");
    setUploadingQris(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "banners");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data?.url) {
        setFormError(data?.error || "Gagal mengunggah gambar QRIS.");
      } else {
        setQrisImageUrl(String(data.url));
      }
    } catch {
      setFormError("Terjadi kesalahan jaringan saat mengunggah gambar QRIS.");
    } finally {
      setUploadingQris(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (name.trim().length < 2) {
      setFormError(
        "Nama Bank / E-Wallet / QRIS wajib diisi (contoh: Bank BCA, DANA, atau QRIS).",
      );
      return;
    }
    if (!accountNumber.trim() && !qrisImageUrl.trim()) {
      setFormError(
        "Mohon isi Nomor Rekening/E-Wallet atau unggah Gambar Barcode QRIS minimal salah satu.",
      );
      return;
    }

    const ok = await onSaveMethod({
      id: editingMethod?.id,
      name: name.trim(),
      accountName: accountName.trim(),
      accountNumber: accountNumber.trim(),
      qrisImageUrl: qrisImageUrl.trim(),
      instructions: instructions.trim(),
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
              Rekening Bank, E-Wallet, &amp; QRIS Manual
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Atur nomor rekening tujuan transfer atau unggah barcode QRIS resmi tempat peserta melakukan pembayaran manual.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="h-10 cursor-pointer rounded-full bg-[#072c4d] px-5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#04182b]"
          >
            + Tambah Rekening / QRIS
          </button>
        </div>

        {methods.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-200 py-14 text-center">
            <p className="text-sm font-bold text-slate-700">
              Belum ada rekening tujuan atau QRIS yang terdaftar.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Tambahkan minimal 1 rekening bank, e-wallet, atau barcode QRIS untuk pembayaran manual peserta.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 h-10 cursor-pointer rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-5 text-xs font-extrabold text-[#04182b]"
            >
              + Tambah Rekening / QRIS Pertama
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {methods.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 ${
                  m.isActive
                    ? "border-slate-200 bg-white shadow-2xs"
                    : "border-slate-200 bg-slate-50/80 opacity-85"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-[#072c4d] px-3 py-1 text-xs font-extrabold text-white">
                      {m.name}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                        m.isActive
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {m.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>

                  {m.accountNumber && (
                    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                      <p className="text-[10px] font-bold text-slate-500 uppercase">
                        Nomor Rekening / Tujuan
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-black text-slate-900">
                        {m.accountNumber}
                      </p>
                      {m.accountName && (
                        <p className="text-xs font-semibold text-slate-600">
                          a.n. {m.accountName}
                        </p>
                      )}
                    </div>
                  )}

                  {m.qrisImageUrl && (
                    <div className="mt-3 flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50/60 px-3.5 py-2.5">
                      <div className="text-xs">
                        <p className="font-extrabold text-[#072c4d]">
                          Gambar Barcode QRIS Tersedia
                        </p>
                        {m.accountName && (
                          <p className="text-[11px] text-slate-600">
                            Merchant: {m.accountName}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewQrisUrl(m.qrisImageUrl)}
                        className="cursor-pointer rounded-lg bg-[#072c4d] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#04182b]"
                      >
                        Lihat QRIS
                      </button>
                    </div>
                  )}

                  {m.instructions && (
                    <p className="mt-3 line-clamp-2 text-xs text-slate-600">
                      {m.instructions}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(m)}
                    className="h-8 flex-1 cursor-pointer rounded-lg border border-[#072c4d] bg-white px-3 text-[11px] font-extrabold text-[#072c4d] hover:bg-sky-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleMethod(m.id)}
                    className="h-8 cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                  >
                    {m.isActive ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteTarget(m)}
                    className="h-8 cursor-pointer rounded-lg border border-red-200 bg-red-50 px-2.5 text-[11px] font-bold text-red-700 hover:bg-red-100"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Lihat Barcode QRIS */}
      {previewQrisUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau Barcode QRIS"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 text-center shadow-2xl">
            <h3 className="text-sm font-extrabold text-slate-900">
              Pratinjau Barcode QRIS
            </h3>
            <img
              src={previewQrisUrl}
              alt="Barcode QRIS"
              className="mx-auto mt-3 max-h-80 w-auto rounded-2xl border border-slate-200 object-contain p-2"
            />
            <button
              type="button"
              onClick={() => setPreviewQrisUrl(null)}
              className="mt-4 h-9 w-full cursor-pointer rounded-xl bg-[#072c4d] text-xs font-extrabold text-white"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Rekening & QRIS */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            editingMethod
              ? "Edit Rekening atau QRIS"
              : "Tambah Rekening atau QRIS"
          }
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingMethod
                  ? "Edit Rekening / QRIS"
                  : "Tambah Rekening / QRIS Baru"}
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
              {formError && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 font-bold text-red-800">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="pm-name"
                    className="block font-bold text-slate-700"
                  >
                    Nama Bank / E-Wallet / QRIS{" "}
                    <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="pm-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Bank BCA / DANA / QRIS"
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 px-3.5 font-semibold text-slate-900 focus:border-[#072c4d] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="pm-holder"
                    className="block font-bold text-slate-700"
                  >
                    Atas Nama / Nama Merchant
                  </label>
                  <input
                    id="pm-holder"
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder="Contoh: PT Tryout Kedinasan"
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 px-3.5 font-semibold text-slate-900 focus:border-[#072c4d] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="pm-number"
                  className="block font-bold text-slate-700"
                >
                  Nomor Rekening / Nomor E-Wallet (Kosongkan jika khusus QRIS)
                </label>
                <input
                  id="pm-number"
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="Contoh: 1234567890"
                  className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 px-3.5 font-mono font-bold text-slate-900 focus:border-[#072c4d] focus:outline-none"
                />
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="font-bold text-slate-800">
                  Gambar Barcode QRIS (Opsional untuk metode QRIS)
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <label className="inline-flex h-9 cursor-pointer items-center rounded-xl bg-[#072c4d] px-3.5 text-[11px] font-extrabold text-white hover:bg-[#04182b]">
                    <span>
                      {uploadingQris
                        ? "Mengunggah..."
                        : qrisImageUrl
                          ? "Ganti Gambar QRIS"
                          : "Upload Gambar QRIS"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingQris}
                      onChange={handleQrisFileChange}
                      className="hidden"
                    />
                  </label>

                  {qrisImageUrl && (
                    <button
                      type="button"
                      onClick={() => setQrisImageUrl("")}
                      className="cursor-pointer text-[11px] font-bold text-red-600 underline"
                    >
                      Hapus Gambar
                    </button>
                  )}
                </div>

                {qrisImageUrl && (
                  <img
                    src={qrisImageUrl}
                    alt="Preview QRIS"
                    className="mt-3 h-36 w-auto rounded-xl border border-slate-200 bg-white object-contain p-1.5"
                  />
                )}
              </div>

              <div>
                <label
                  htmlFor="pm-instructions"
                  className="block font-bold text-slate-700"
                >
                  Instruksi Tambahan untuk Peserta
                </label>
                <textarea
                  id="pm-instructions"
                  rows={2}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Contoh: Transfer sesuai nominal paket, lalu kirim foto struk bukti transfer ke Chat."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 font-medium text-slate-900 focus:border-[#072c4d] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <label className="flex cursor-pointer items-center gap-2 font-bold text-slate-800">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 accent-[#072c4d]"
                  />
                  <span>Aktifkan metode pembayaran ini</span>
                </label>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-600">
                    Urutan:
                  </span>
                  <input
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
                  disabled={uploadingQris}
                  className="h-10 cursor-pointer rounded-xl bg-[#072c4d] px-5 font-extrabold text-white shadow-sm hover:bg-[#04182b] disabled:opacity-60"
                >
                  Simpan Metode
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmActionModal
        open={Boolean(confirmDeleteTarget)}
        title="Hapus Rekening / QRIS Ini?"
        description={
          confirmDeleteTarget ? (
            <>
              Anda yakin ingin menghapus permanen metode pembayaran{" "}
              <strong>{confirmDeleteTarget.name}</strong> dari database? Riwayat
              invoice lama yang pernah memakai metode ini tetap tersimpan aman.
            </>
          ) : null
        }
        confirmLabel="Ya, Hapus Metode"
        onCancel={() => setConfirmDeleteTarget(null)}
        onConfirm={() => {
          if (!confirmDeleteTarget) return;
          const id = confirmDeleteTarget.id;
          setConfirmDeleteTarget(null);
          void onDeleteMethod(id);
        }}
      />
    </div>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import {
  completeProfileModalAction,
  type ProfileFieldErrors,
} from "@/app/actions/profile-actions";

export type ProfileModalInitialValues = {
  name: string;
  gender: "MALE" | "FEMALE" | "";
  whatsappLocal: string;
  domicile: string;
  institution: string;
};

export function ProfileCompletionModal({
  mode,
  initialValues,
  planName,
  onClose,
  onCompleted,
}: {
  mode: "session-reminder" | "checkout-required";
  initialValues: ProfileModalInitialValues;
  planName?: string;
  onClose: () => void;
  onCompleted: (updated: ProfileModalInitialValues) => void;
}) {
  const [name, setName] = useState(initialValues.name);
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "">(
    initialValues.gender,
  );
  const [whatsapp, setWhatsapp] = useState(initialValues.whatsappLocal);
  const [domicile, setDomicile] = useState(initialValues.domicile);
  const [institution, setInstitution] = useState(initialValues.institution);

  const [isSaving, setIsSaving] = useState(false);
  const [globalError, setGlobalError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({});

  function handleWhatsappChange(rawValue: string) {
    let digits = rawValue.replace(/\D/g, "");
    if (digits.startsWith("628")) {
      digits = digits.slice(2);
    } else if (digits.startsWith("08")) {
      digits = digits.slice(1);
    } else if (digits.startsWith("0")) {
      digits = digits.replace(/^0+/, "");
    }
    setWhatsapp(digits.slice(0, 13));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSaving) return;

    setGlobalError("");
    setFieldErrors({});
    setIsSaving(true);

    try {
      const res = await completeProfileModalAction({
        name,
        gender,
        whatsapp,
        domicile,
        institution,
      });

      if (!res.ok) {
        if (res.fieldErrors) {
          setFieldErrors(res.fieldErrors);
        }
        if (res.error) {
          setGlobalError(res.error);
        }
        return;
      }

      onCompleted({
        name: name.trim(),
        gender: gender === "FEMALE" ? "FEMALE" : "MALE",
        whatsappLocal: whatsapp,
        domicile: domicile.trim(),
        institution: institution.trim(),
      });
    } catch {
      setGlobalError(
        "Koneksi ke server terputus saat menyimpan profil. Silakan coba lagi.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  const isCheckoutGate = mode === "checkout-required";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide uppercase ${
                isCheckoutGate
                  ? "bg-amber-100 text-amber-900"
                  : "bg-sky-100 text-[#072c4d]"
              }`}
            >
              {isCheckoutGate
                ? "Langkah 1 dari 2 • Lengkapi Data Diri"
                : "Lengkapi Profil Peserta"}
            </span>
            <h2
              id="profile-modal-title"
              className="mt-1.5 text-lg font-extrabold text-slate-900"
            >
              {isCheckoutGate
                ? "Lengkapi Data Sebelum Checkout Pro"
                : "Lengkapi Data Diri Anda"}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
              {isCheckoutGate
                ? `Data ini diperlukan untuk pencetakan Invoice Resmi, ID Card Member Pro${planName ? ` (${planName})` : ""}, dan konfirmasi aktivasi via WhatsApp.`
                : "Lengkapi profil singkat agar sertifikat nilai tryout, peringkat nasional, dan layanan akun tercatat akurat."}
            </p>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Tutup pop-up profil"
            className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        {globalError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800"
          >
            {globalError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3.5">
          {/* 1. Nama Lengkap */}
          <div>
            <label
              htmlFor="modal-profile-name"
              className="mb-1 block text-xs font-bold text-slate-800"
            >
              Nama Lengkap <span className="text-red-600">*</span>
            </label>
            <input
              id="modal-profile-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Masukkan nama lengkap sesuai identitas"
              className={`h-11 w-full rounded-xl border px-3.5 text-sm text-slate-900 placeholder-slate-400 transition focus:bg-white focus:ring-2 focus:outline-none ${
                fieldErrors.name
                  ? "border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-500/20"
                  : "border-slate-200 bg-slate-50 focus:border-[#072c4d] focus:ring-[#072c4d]/20"
              }`}
            />
            {fieldErrors.name && (
              <p className="mt-1 text-xs font-semibold text-red-700">
                {fieldErrors.name}
              </p>
            )}
          </div>

          {/* 2. Jenis Kelamin */}
          <fieldset>
            <legend className="mb-1 block text-xs font-bold text-slate-800">
              Jenis Kelamin <span className="text-red-600">*</span>
            </legend>
            <div className="grid grid-cols-2 gap-2.5">
              <label
                htmlFor="modal-gender-male"
                className={`flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 text-xs font-bold transition select-none ${
                  gender === "MALE"
                    ? "border-[#072c4d] bg-[#072c4d]/8 text-[#072c4d] ring-2 ring-[#072c4d]/20"
                    : fieldErrors.gender
                      ? "border-red-400 bg-red-50/40 text-slate-800"
                      : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
                }`}
              >
                <input
                  id="modal-gender-male"
                  type="radio"
                  name="modal-gender"
                  value="MALE"
                  checked={gender === "MALE"}
                  onChange={() => setGender("MALE")}
                  className="h-4 w-4 accent-[#072c4d]"
                />
                <span>Laki-Laki</span>
              </label>

              <label
                htmlFor="modal-gender-female"
                className={`flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 text-xs font-bold transition select-none ${
                  gender === "FEMALE"
                    ? "border-[#072c4d] bg-[#072c4d]/8 text-[#072c4d] ring-2 ring-[#072c4d]/20"
                    : fieldErrors.gender
                      ? "border-red-400 bg-red-50/40 text-slate-800"
                      : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
                }`}
              >
                <input
                  id="modal-gender-female"
                  type="radio"
                  name="modal-gender"
                  value="FEMALE"
                  checked={gender === "FEMALE"}
                  onChange={() => setGender("FEMALE")}
                  className="h-4 w-4 accent-[#072c4d]"
                />
                <span>Perempuan</span>
              </label>
            </div>
            {fieldErrors.gender && (
              <p className="mt-1 text-xs font-semibold text-red-700">
                {fieldErrors.gender}
              </p>
            )}
          </fieldset>

          {/* 3. Nomor WhatsApp Aktif */}
          <div>
            <label
              htmlFor="modal-profile-whatsapp"
              className="mb-1 block text-xs font-bold text-slate-800"
            >
              Nomor WhatsApp Aktif <span className="text-red-600">*</span>
            </label>
            <div
              className={`flex h-11 items-center overflow-hidden rounded-xl border transition focus-within:bg-white focus-within:ring-2 ${
                fieldErrors.whatsapp
                  ? "border-red-500 bg-red-50/40 focus-within:border-red-600 focus-within:ring-red-500/20"
                  : "border-slate-200 bg-slate-50 focus-within:border-[#072c4d] focus-within:ring-[#072c4d]/20"
              }`}
            >
              <span className="flex h-full items-center border-r border-slate-300 bg-[#072c4d] px-3 text-xs font-bold text-white select-none">
                +62
              </span>
              <input
                id="modal-profile-whatsapp"
                type="tel"
                inputMode="numeric"
                required
                value={whatsapp}
                onChange={(e) => handleWhatsappChange(e.target.value)}
                placeholder="81234567890 (tanpa angka 0 di depan)"
                className="h-full w-full bg-transparent px-3 text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none"
              />
            </div>
            {fieldErrors.whatsapp && (
              <p className="mt-1 text-xs font-semibold text-red-700">
                {fieldErrors.whatsapp}
              </p>
            )}
          </div>

          {/* 4. Instansi (Opsional) */}
          <div>
            <label
              htmlFor="modal-profile-institution"
              className="mb-1 block text-xs font-bold text-slate-800"
            >
              Instansi{" "}
              <span className="font-normal text-slate-500">(Opsional)</span>
            </label>
            <input
              id="modal-profile-institution"
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="Contoh: SMAN 1 Soppeng / Universitas Hasanuddin"
              className={`h-11 w-full rounded-xl border px-3.5 text-sm text-slate-900 placeholder-slate-400 transition focus:bg-white focus:ring-2 focus:outline-none ${
                fieldErrors.institution
                  ? "border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-500/20"
                  : "border-slate-200 bg-slate-50 focus:border-[#072c4d] focus:ring-[#072c4d]/20"
              }`}
            />
            {fieldErrors.institution && (
              <p className="mt-1 text-xs font-semibold text-red-700">
                {fieldErrors.institution}
              </p>
            )}
          </div>

          {/* 5. Alamat Domisili */}
          <div>
            <label
              htmlFor="modal-profile-domicile"
              className="mb-1 block text-xs font-bold text-slate-800"
            >
              Alamat Domisili <span className="text-red-600">*</span>
            </label>
            <textarea
              id="modal-profile-domicile"
              rows={2}
              required
              value={domicile}
              onChange={(e) => setDomicile(e.target.value)}
              placeholder="Kecamatan, Kota/Kabupaten, Provinsi"
              className={`w-full resize-none rounded-xl border p-3 text-sm text-slate-900 placeholder-slate-400 transition focus:bg-white focus:ring-2 focus:outline-none ${
                fieldErrors.domicile
                  ? "border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-500/20"
                  : "border-slate-200 bg-slate-50 focus:border-[#072c4d] focus:ring-[#072c4d]/20"
              }`}
            />
            {fieldErrors.domicile && (
              <p className="mt-1 text-xs font-semibold text-red-700">
                {fieldErrors.domicile}
              </p>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="h-11 cursor-pointer rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
            >
              {isCheckoutGate ? "Batal" : "Nanti Saja"}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="h-11 cursor-pointer rounded-xl bg-[#072c4d] px-5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#04182b] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving
                ? "Menyimpan..."
                : isCheckoutGate
                  ? "Simpan & Lanjut Checkout"
                  : "Simpan Data Diri"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

"use client";

import { useActionState, useState } from "react";
import {
  saveProfileAction,
  type ProfileActionState,
} from "@/app/actions/profile-actions";

const initialState: ProfileActionState = {};

export type InitialProfileData = {
  name: string;
  email: string;
  gender: "MALE" | "FEMALE" | "";
  whatsappLocal: string; // Bagian setelah +62, misal "81234567890"
  domicile: string;
  institution: string;
};

export function OnboardingForm({
  initialData,
  mode = "onboarding",
  nextPath = "/dashboard",
}: {
  initialData: InitialProfileData;
  mode?: "onboarding" | "edit";
  nextPath?: string;
}) {
  const [state, formAction, isPending] = useActionState(
    saveProfileAction,
    initialState,
  );

  const [name, setName] = useState(initialData.name);
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "">(
    initialData.gender,
  );
  const [whatsapp, setWhatsapp] = useState(initialData.whatsappLocal);
  const [domicile, setDomicile] = useState(initialData.domicile);
  const [institution, setInstitution] = useState(initialData.institution);

  const nameError = state.fieldErrors?.name;
  const genderError = state.fieldErrors?.gender;
  const whatsappError = state.fieldErrors?.whatsapp;
  const domicileError = state.fieldErrors?.domicile;
  const institutionError = state.fieldErrors?.institution;

  /**
   * Filter otomatis agar user tidak mengetik angka 0 atau +62 lagi di depan:
   * - Hanya menerima angka
   * - Jika user mengetik "0812..." -> otomatis dipotong jadi "812..."
   * - Jika user paste "62812..." -> otomatis dipotong jadi "812..."
   */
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

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
        {mode === "onboarding" ? "Lengkapi Profil Akun" : "Profil Pribadi"}
      </h1>
      <p className="mt-1 text-xs text-slate-600">
        {mode === "onboarding"
          ? "Lengkapi data diri kamu sekali saja sebelum mengakses modul & tryout."
          : "Perbarui informasi data diri dan nomor WhatsApp aktif kamu."}
      </p>

      {state.success && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900"
        >
          {state.success}
        </div>
      )}

      <form action={formAction} noValidate className="mt-5 space-y-4">
        <input type="hidden" name="mode" value={mode} />
        <input type="hidden" name="nextPath" value={nextPath} />

        {/* 1. Nama Lengkap * */}
        <div>
          <label
            htmlFor="profile-name"
            className="mb-1.5 block text-xs font-bold text-slate-800"
          >
            Nama Lengkap <span className="text-red-600">*</span>
          </label>
          <div
            className={`flex h-12 items-center gap-3 rounded-xl border px-3.5 transition focus-within:bg-white focus-within:ring-2 ${nameError
              ? "border-red-500 bg-red-50/40 focus-within:border-red-600 focus-within:ring-red-500/20"
              : "border-slate-200 bg-slate-100 focus-within:border-[#072c4d] focus-within:ring-[#072c4d]/25"
              }`}
          >
            <svg
              className={`h-5 w-5 shrink-0 ${nameError ? "text-red-600" : "text-slate-600"}`}
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2c-3.33 0-10 1.67-10 5v3h20v-3c0-3.33-6.67-5-10-5z" />
            </svg>
            <input
              id="profile-name"
              type="text"
              name="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              aria-required="true"
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? "profile-name-error" : undefined}
              placeholder="Masukkan nama lengkap sesuai identitas"
              className="h-full w-full bg-transparent text-sm text-slate-900 placeholder-slate-500 focus:outline-none"
            />
          </div>
          {nameError && (
            <p
              id="profile-name-error"
              role="alert"
              aria-live="assertive"
              className="mt-1 pl-1 text-xs font-semibold text-red-700"
            >
              {nameError}
            </p>
          )}
        </div>

        {/* 2. Jenis Kelamin * (Laki-Laki / Perempuan) */}
        <fieldset
          aria-required="true"
          aria-invalid={Boolean(genderError)}
          aria-describedby={genderError ? "profile-gender-error" : undefined}
        >
          <legend className="mb-1.5 block text-xs font-bold text-slate-800">
            Jenis Kelamin <span className="text-red-600">*</span>
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <label
              htmlFor="gender-male"
              className={`flex h-12 cursor-pointer items-center gap-3 rounded-xl border px-3.5 text-sm font-semibold transition select-none ${gender === "MALE"
                ? "border-[#072c4d] bg-[#072c4d]/8 text-[#072c4d] ring-2 ring-[#072c4d]/20"
                : genderError
                  ? "border-red-400 bg-red-50/40 text-slate-800"
                  : "border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200/60"
                }`}
            >
              <input
                id="gender-male"
                type="radio"
                name="gender"
                value="MALE"
                checked={gender === "MALE"}
                onChange={() => setGender("MALE")}
                className="h-4 w-4 accent-[#072c4d]"
              />
              <span>Laki-Laki</span>
            </label>

            <label
              htmlFor="gender-female"
              className={`flex h-12 cursor-pointer items-center gap-3 rounded-xl border px-3.5 text-sm font-semibold transition select-none ${gender === "FEMALE"
                ? "border-[#072c4d] bg-[#072c4d]/8 text-[#072c4d] ring-2 ring-[#072c4d]/20"
                : genderError
                  ? "border-red-400 bg-red-50/40 text-slate-800"
                  : "border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200/60"
                }`}
            >
              <input
                id="gender-female"
                type="radio"
                name="gender"
                value="FEMALE"
                checked={gender === "FEMALE"}
                onChange={() => setGender("FEMALE")}
                className="h-4 w-4 accent-[#072c4d]"
              />
              <span>Perempuan</span>
            </label>
          </div>
          {genderError && (
            <p
              id="profile-gender-error"
              role="alert"
              aria-live="assertive"
              className="mt-1 pl-1 text-xs font-semibold text-red-700"
            >
              {genderError}
            </p>
          )}
        </fieldset>

        {/* 3. Nomor WhatsApp Aktif * (Prefix +62 sudah tersedia, user tinggal ketik 8xxxx) */}
        <div>
          <label
            htmlFor="profile-whatsapp"
            className="mb-1.5 block text-xs font-bold text-slate-800"
          >
            Nomor WhatsApp Aktif <span className="text-red-600">*</span>
          </label>
          <div
            className={`flex h-12 items-center overflow-hidden rounded-xl border transition focus-within:bg-white focus-within:ring-2 ${whatsappError
              ? "border-red-500 bg-red-50/40 focus-within:border-red-600 focus-within:ring-red-500/20"
              : "border-slate-200 bg-slate-100 focus-within:border-[#072c4d] focus-within:ring-[#072c4d]/25"
              }`}
          >
            {/* Prefix Permanen +62 */}
            <span
              aria-hidden="true"
              className="flex h-full items-center gap-1.5 border-r border-slate-300 bg-[#072c4d] px-3.5 text-sm font-bold text-white select-none"
            >
              +62
            </span>
            <input
              id="profile-whatsapp"
              type="tel"
              inputMode="numeric"
              name="whatsapp"
              required
              value={whatsapp}
              onChange={(e) => handleWhatsappChange(e.target.value)}
              autoComplete="tel-national"
              aria-required="true"
              aria-invalid={Boolean(whatsappError)}
              aria-describedby={
                whatsappError
                  ? "profile-whatsapp-error"
                  : "profile-whatsapp-hint"
              }
              placeholder="81234567890 (tanpa angka 0 di depan)"
              className="h-full w-full bg-transparent px-3.5 text-sm font-medium text-slate-900 placeholder-slate-500 focus:outline-none"
            />
          </div>
          <p
            id="profile-whatsapp-hint"
            className="mt-1 pl-1 text-[11px] text-slate-600"
          >
            Tersimpan sebagai:{" "}
            <strong className="font-mono text-[#072c4d]">
              62{whatsapp || "8xxxxx"}
            </strong>
          </p>
          {whatsappError && (
            <p
              id="profile-whatsapp-error"
              role="alert"
              aria-live="assertive"
              className="mt-1 pl-1 text-xs font-semibold text-red-700"
            >
              {whatsappError}
            </p>
          )}
        </div>

        {/* 4. Instansi (Opsional) */}
        <div>
          <label
            htmlFor="profile-institution"
            className="mb-1.5 block text-xs font-bold text-slate-800"
          >
            Instansi{" "}
            <span className="font-normal text-slate-500">(Opsional)</span>
          </label>
          <div
            className={`flex h-12 items-center gap-3 rounded-xl border px-3.5 transition focus-within:bg-white focus-within:ring-2 ${institutionError
              ? "border-red-500 bg-red-50/40 focus-within:border-red-600 focus-within:ring-red-500/20"
              : "border-slate-200 bg-slate-100 focus-within:border-[#072c4d] focus-within:ring-[#072c4d]/25"
              }`}
          >
            <svg
              className={`h-5 w-5 shrink-0 ${institutionError ? "text-red-600" : "text-slate-600"}`}
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 3 1 9l11 6 9-4.91V17h2V9L12 3zm0 14.2L5 13.38V17l7 4 7-4v-3.62l-7 3.82z" />
            </svg>
            <input
              id="profile-institution"
              type="text"
              name="institution"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              aria-invalid={Boolean(institutionError)}
              aria-describedby={
                institutionError ? "profile-institution-error" : undefined
              }
              placeholder="Contoh: Sman 1 Soppeng"
              className="h-full w-full bg-transparent text-sm text-slate-900 placeholder-slate-500 focus:outline-none"
            />
          </div>
          {institutionError && (
            <p
              id="profile-institution-error"
              role="alert"
              aria-live="assertive"
              className="mt-1 pl-1 text-xs font-semibold text-red-700"
            >
              {institutionError}
            </p>
          )}
        </div>

        {/* 5. Alamat Domisili * */}
        <div>
          <label
            htmlFor="profile-domicile"
            className="mb-1.5 block text-xs font-bold text-slate-800"
          >
            Alamat Domisili <span className="text-red-600">*</span>
          </label>
          <div
            className={`flex items-start gap-3 rounded-xl border p-3.5 transition focus-within:bg-white focus-within:ring-2 ${domicileError
              ? "border-red-500 bg-red-50/40 focus-within:border-red-600 focus-within:ring-red-500/20"
              : "border-slate-200 bg-slate-100 focus-within:border-[#072c4d] focus-within:ring-[#072c4d]/25"
              }`}
          >
            <svg
              className={`mt-0.5 h-5 w-5 shrink-0 ${domicileError ? "text-red-600" : "text-slate-600"}`}
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
            </svg>
            <textarea
              id="profile-domicile"
              name="domicile"
              rows={2}
              required
              value={domicile}
              onChange={(e) => setDomicile(e.target.value)}
              aria-required="true"
              aria-invalid={Boolean(domicileError)}
              aria-describedby={
                domicileError ? "profile-domicile-error" : undefined
              }
              placeholder="Kecamatan, Kota/Kabupaten, Provinsi"
              className="w-full resize-none bg-transparent text-sm text-slate-900 placeholder-slate-500 focus:outline-none"
            />
          </div>
          {domicileError && (
            <p
              id="profile-domicile-error"
              role="alert"
              aria-live="assertive"
              className="mt-1 pl-1 text-xs font-semibold text-red-700"
            >
              {domicileError}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isPending}
          aria-busy={isPending}
          className="h-12 w-full cursor-pointer rounded-xl bg-[#072c4d] text-sm font-bold text-white shadow-md transition hover:bg-[#04182b] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending
            ? "Menyimpan Profil..."
            : mode === "onboarding"
              ? "Simpan & Masuk ke Dashboard"
              : "Simpan Perubahan Profil"}
        </button>
      </form>
    </div>
  );
}

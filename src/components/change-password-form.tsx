"use client";

import { useActionState, useState } from "react";
import {
  changePasswordAction,
  type PasswordActionState,
} from "@/app/actions/profile-actions";

const initialState: PasswordActionState = {};

export function ChangePasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [state, formAction, isPending] = useActionState(
    changePasswordAction,
    initialState,
  );

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const currentError = state.fieldErrors?.currentPassword;
  const newError = state.fieldErrors?.newPassword;
  const confirmError = state.fieldErrors?.confirmPassword;

  // Indikator kekuatan password real-time
  const hasMinLength = newPassword.length >= 8;
  const hasUpperLower =
    /[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const showChecklist = newPassword.length > 0 || Boolean(newError);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {hasPassword ? "Keamanan & Ubah Kata Sandi" : "Buat Kata Sandi Akun"}
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            {hasPassword
              ? "Perbarui kata sandi akun pribadimu secara berkala untuk menjaga keamanan."
              : "Akun kamu saat ini terhubung melalui Google. Buat kata sandi agar kamu juga bisa login dengan Email & Password."}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-[#072c4d]">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Enkripsi Scrypt Aktif
        </span>
      </div>

      {state.error && (
        <div
          role="alert"
          aria-live="assertive"
          className="mt-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800"
        >
          {state.error}
        </div>
      )}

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
        {/* 1. Password Saat Ini (Hanya muncul jika user sudah punya password) */}
        {hasPassword && (
          <div>
            <label
              htmlFor="current-password"
              className="mb-1.5 block text-xs font-bold text-slate-800"
            >
              Kata Sandi Saat Ini <span className="text-red-600">*</span>
            </label>
            <div
              className={`flex h-12 items-center gap-3 rounded-xl border px-3.5 transition focus-within:bg-white focus-within:ring-2 ${currentError
                  ? "border-red-500 bg-red-50/40 focus-within:border-red-600 focus-within:ring-red-500/20"
                  : "border-slate-200 bg-slate-100 focus-within:border-[#072c4d] focus-within:ring-[#072c4d]/25"
                }`}
            >
              <svg
                className={`h-5 w-5 shrink-0 ${currentError ? "text-red-600" : "text-slate-600"}`}
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zM9 8V6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9z" />
              </svg>
              <input
                id="current-password"
                type={showCurrent ? "text" : "password"}
                name="currentPassword"
                required
                autoComplete="current-password"
                aria-required="true"
                aria-invalid={Boolean(currentError)}
                aria-describedby={
                  currentError ? "current-password-error" : undefined
                }
                placeholder="Masukkan kata sandi kamu saat ini"
                className="h-full w-full bg-transparent text-sm text-slate-900 placeholder-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                aria-label={
                  showCurrent
                    ? "Sembunyikan kata sandi saat ini"
                    : "Tampilkan kata sandi saat ini"
                }
                aria-pressed={showCurrent}
                className="cursor-pointer rounded-md p-1 text-slate-600 transition hover:text-[#072c4d]"
              >
                {showCurrent ? (
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
            {currentError && (
              <p
                id="current-password-error"
                role="alert"
                aria-live="assertive"
                className="mt-1.5 pl-1 text-xs font-semibold text-red-700"
              >
                {currentError}
              </p>
            )}
          </div>
        )}

        {/* 2. Password Baru + Checklist Kekuatan */}
        <div>
          <label
            htmlFor="new-password"
            className="mb-1.5 block text-xs font-bold text-slate-800"
          >
            Kata Sandi Baru <span className="text-red-600">*</span>
          </label>
          <div
            className={`flex h-12 items-center gap-3 rounded-xl border px-3.5 transition focus-within:bg-white focus-within:ring-2 ${newError
                ? "border-red-500 bg-red-50/40 focus-within:border-red-600 focus-within:ring-red-500/20"
                : "border-slate-200 bg-slate-100 focus-within:border-[#072c4d] focus-within:ring-[#072c4d]/25"
              }`}
          >
            <svg
              className={`h-5 w-5 shrink-0 ${newError ? "text-red-600" : "text-slate-600"}`}
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zM9 8V6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9z" />
            </svg>
            <input
              id="new-password"
              type={showNew ? "text" : "password"}
              name="newPassword"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              aria-required="true"
              aria-invalid={Boolean(newError)}
              aria-describedby="change-password-rules"
              placeholder="Masukkan kata sandi baru"
              className="h-full w-full bg-transparent text-sm text-slate-900 placeholder-slate-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              aria-label={
                showNew
                  ? "Sembunyikan kata sandi baru"
                  : "Tampilkan kata sandi baru"
              }
              aria-pressed={showNew}
              className="cursor-pointer rounded-md p-1 text-slate-600 transition hover:text-[#072c4d]"
            >
              {showNew ? (
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
          {newError && (
            <p
              role="alert"
              aria-live="assertive"
              className="mt-1.5 pl-1 text-xs font-semibold text-red-700"
            >
              {newError}
            </p>
          )}

          {showChecklist && (
            <ul
              id="change-password-rules"
              aria-label="Syarat kekuatan kata sandi baru"
              className="mt-2 grid grid-cols-1 gap-1 rounded-xl bg-slate-50 px-3 py-2 text-xs sm:grid-cols-3"
            >
              <li
                className={`flex items-center gap-1.5 font-medium ${hasMinLength ? "text-emerald-700" : "text-slate-500"
                  }`}
              >
                <span aria-hidden="true">{hasMinLength ? "✓" : "•"}</span>
                Min. 8 karakter
              </li>
              <li
                className={`flex items-center gap-1.5 font-medium ${hasUpperLower ? "text-emerald-700" : "text-slate-500"
                  }`}
              >
                <span aria-hidden="true">{hasUpperLower ? "✓" : "•"}</span>
                Huruf Besar &amp; kecil
              </li>
              <li
                className={`flex items-center gap-1.5 font-medium ${hasNumber ? "text-emerald-700" : "text-slate-500"
                  }`}
              >
                <span aria-hidden="true">{hasNumber ? "✓" : "•"}</span>
                Mengandung angka
              </li>
            </ul>
          )}
        </div>

        {/* 3. Konfirmasi Password Baru */}
        <div>
          <label
            htmlFor="confirm-new-password"
            className="mb-1.5 block text-xs font-bold text-slate-800"
          >
            Konfirmasi Kata Sandi Baru <span className="text-red-600">*</span>
          </label>
          <div
            className={`flex h-12 items-center gap-3 rounded-xl border px-3.5 transition focus-within:bg-white focus-within:ring-2 ${confirmError
                ? "border-red-500 bg-red-50/40 focus-within:border-red-600 focus-within:ring-red-500/20"
                : "border-slate-200 bg-slate-100 focus-within:border-[#072c4d] focus-within:ring-[#072c4d]/25"
              }`}
          >
            <svg
              className={`h-5 w-5 shrink-0 ${confirmError ? "text-red-600" : "text-slate-600"}`}
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" />
            </svg>
            <input
              id="confirm-new-password"
              type={showNew ? "text" : "password"}
              name="confirmPassword"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              aria-required="true"
              aria-invalid={Boolean(confirmError)}
              aria-describedby={
                confirmError ? "confirm-new-password-error" : undefined
              }
              placeholder="Ketik ulang kata sandi baru"
              className="h-full w-full bg-transparent text-sm text-slate-900 placeholder-slate-500 focus:outline-none"
            />
          </div>
          {confirmError && (
            <p
              id="confirm-new-password-error"
              role="alert"
              aria-live="assertive"
              className="mt-1.5 pl-1 text-xs font-semibold text-red-700"
            >
              {confirmError}
            </p>
          )}
        </div>

        {/* Opsi cabut token perangkat lain */}
        <label
          htmlFor="revoke-other-devices"
          className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-700 select-none"
        >
          <input
            id="revoke-other-devices"
            type="checkbox"
            name="revokeOtherDevices"
            className="h-4 w-4 rounded border-slate-400 accent-[#072c4d]"
          />
          <span>
            Keluarkan semua sesi login di perangkat lain setelah mengganti kata sandi
          </span>
        </label>

        <button
          type="submit"
          disabled={isPending}
          aria-busy={isPending}
          className="h-12 w-full cursor-pointer rounded-xl bg-[#072c4d] text-sm font-bold text-white shadow-md transition hover:bg-[#04182b] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending
            ? "Menyimpan Kata Sandi..."
            : hasPassword
              ? "Perbarui Kata Sandi"
              : "Simpan Kata Sandi Baru"}
        </button>
      </form>
    </div>
  );
}

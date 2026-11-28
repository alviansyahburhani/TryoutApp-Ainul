"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import {
  resetPasswordAction,
  type ActionState,
} from "@/app/actions/auth-actions";

const initialState: ActionState = {};

export function ResetPasswordForm({
  email,
  token,
}: {
  email: string;
  token: string;
}) {
  const [state, formAction, isPending] = useActionState(
    resetPasswordAction,
    initialState,
  );
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const passwordError = state.fieldErrors?.password;
  const confirmError = state.fieldErrors?.confirmPassword;

  const hasMinLength = password.length >= 8;
  const hasUpperLower = /[A-Z]/.test(password) && /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const showChecklist = password.length > 0 || Boolean(passwordError);

  return (
    <div>
      <h1 className="text-3xl font-extrabold text-slate-900">Reset Password</h1>
      <p className="mt-1.5 text-xs text-slate-600">
        Buat password baru untuk <strong>{email || "akunmu"}</strong>. Semua sesi perangkat lama akan otomatis dikeluarkan.
      </p>

      {state.error && (
        <div
          id="reset-error-alert"
          role="alert"
          aria-live="assertive"
          className="mt-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800"
        >
          {state.error}
        </div>
      )}

      {state.success ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-5 space-y-4 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs text-emerald-900"
        >
          <p className="font-semibold">{state.success}</p>
          <Link
            href="/login"
            className="flex h-12 w-full items-center justify-center rounded-xl bg-[#072c4d] font-bold text-white"
          >
            Ke Halaman Sign in
          </Link>
        </div>
      ) : (
        <form action={formAction} noValidate className="mt-6 space-y-3.5">
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="token" value={token} />

          <div>
            <label htmlFor="reset-password" className="sr-only">
              Kata Sandi Baru (minimal 8 karakter, A-z, 0-9)
            </label>
            <div
              className={`flex h-12 items-center gap-3 rounded-xl border px-3.5 transition focus-within:bg-white focus-within:ring-2 ${
                passwordError
                  ? "border-red-500 bg-red-50/40 focus-within:border-red-600 focus-within:ring-red-500/20"
                  : "border-slate-200 bg-slate-100 focus-within:border-[#072c4d] focus-within:ring-[#072c4d]/25"
              }`}
            >
              <svg
                className={`h-5 w-5 shrink-0 ${passwordError ? "text-red-600" : "text-slate-600"}`}
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zM9 8V6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9z" />
              </svg>
              <input
                id="reset-password"
                type={showPassword ? "text" : "password"}
                name="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-required="true"
                aria-invalid={Boolean(passwordError)}
                aria-describedby="reset-password-rules"
                placeholder="Password Baru"
                className="h-full w-full bg-transparent text-sm text-slate-900 placeholder-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={
                  showPassword
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
                aria-pressed={showPassword}
                className="cursor-pointer rounded-md p-1 text-slate-600 transition hover:text-[#072c4d]"
              >
                {showPassword ? (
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
            {passwordError && (
              <p
                role="alert"
                aria-live="assertive"
                className="mt-1.5 pl-1 text-xs font-semibold text-red-700"
              >
                {passwordError}
              </p>
            )}

            {showChecklist && (
              <ul
                id="reset-password-rules"
                aria-label="Syarat kekuatan kata sandi"
                className="mt-2 grid grid-cols-1 gap-1 rounded-xl bg-slate-50 px-3 py-2 text-xs sm:grid-cols-3"
              >
                <li
                  className={`flex items-center gap-1.5 font-medium ${
                    hasMinLength ? "text-emerald-700" : "text-slate-500"
                  }`}
                >
                  <span aria-hidden="true">{hasMinLength ? "✓" : "•"}</span>
                  Min. 8 karakter
                </li>
                <li
                  className={`flex items-center gap-1.5 font-medium ${
                    hasUpperLower ? "text-emerald-700" : "text-slate-500"
                  }`}
                >
                  <span aria-hidden="true">{hasUpperLower ? "✓" : "•"}</span>
                  Huruf Besar &amp; kecil
                </li>
                <li
                  className={`flex items-center gap-1.5 font-medium ${
                    hasNumber ? "text-emerald-700" : "text-slate-500"
                  }`}
                >
                  <span aria-hidden="true">{hasNumber ? "✓" : "•"}</span>
                  Mengandung angka
                </li>
              </ul>
            )}
          </div>

          <div>
            <label htmlFor="reset-confirm-password" className="sr-only">
              Konfirmasi Kata Sandi Baru
            </label>
            <div
              className={`flex h-12 items-center gap-3 rounded-xl border px-3.5 transition focus-within:bg-white focus-within:ring-2 ${
                confirmError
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
                id="reset-confirm-password"
                type={showPassword ? "text" : "password"}
                name="confirmPassword"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                aria-required="true"
                aria-invalid={Boolean(confirmError)}
                aria-describedby={
                  confirmError ? "reset-confirm-error" : undefined
                }
                placeholder="Konfirmasi Password Baru"
                className="h-full w-full bg-transparent text-sm text-slate-900 placeholder-slate-500 focus:outline-none"
              />
            </div>
            {confirmError && (
              <p
                id="reset-confirm-error"
                role="alert"
                aria-live="assertive"
                className="mt-1.5 pl-1 text-xs font-semibold text-red-700"
              >
                {confirmError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isPending}
            aria-busy={isPending}
            className="h-12 w-full cursor-pointer rounded-xl bg-[#072c4d] text-sm font-bold text-white shadow-md transition hover:bg-[#04182b] disabled:opacity-60"
          >
            {isPending ? "Menyimpan..." : "Simpan Password Baru"}
          </button>
        </form>
      )}
    </div>
  );
}

"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import {
  registerUserAction,
  loginWithGoogleAction,
  type ActionState,
} from "@/app/actions/auth-actions";

const initialState: ActionState = {};

export function RegisterForm({ nextPath = "/dashboard" }: { nextPath?: string }) {
  const onboardingRedirect =
    nextPath && nextPath !== "/dashboard"
      ? `/onboarding?next=${encodeURIComponent(nextPath)}`
      : "/dashboard";
  const signInHref =
    nextPath && nextPath !== "/dashboard"
      ? `/login?callbackUrl=${encodeURIComponent(nextPath)}`
      : "/login";
  const [state, formAction, isPending] = useActionState(
    registerUserAction,
    initialState,
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const nameError = state.fieldErrors?.name;
  const emailError = state.fieldErrors?.email;
  const passwordError = state.fieldErrors?.password;
  const confirmError = state.fieldErrors?.confirmPassword;

  // Indikator kekuatan password real-time
  const hasMinLength = password.length >= 8;
  const hasUpperLower = /[A-Z]/.test(password) && /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const showChecklist = password.length > 0 || Boolean(passwordError);

  return (
    <div>
      <h1 className="text-3xl font-extrabold text-slate-900">Sign up</h1>
      <p className="mt-1.5 text-xs text-slate-600">
        Buat akun pribadi untuk mulai belajar modul &amp; mengerjakan tryout
      </p>

      {state.error && (
        <div
          id="register-global-error"
          role="alert"
          aria-live="assertive"
          className="mt-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800"
        >
          {state.error}
        </div>
      )}

      <form action={formAction} noValidate className="mt-6 space-y-3.5">
        <input type="hidden" name="callbackUrl" value={onboardingRedirect} />
        {/* Nama Lengkap */}
        <div>
          <label htmlFor="register-name" className="sr-only">
            Nama Lengkap
          </label>
          <div
            className={`flex h-12 items-center gap-3 rounded-xl border px-3.5 transition focus-within:bg-white focus-within:ring-2 ${
              nameError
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
              id="register-name"
              type="text"
              name="name"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              aria-required="true"
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? "register-name-error" : undefined}
              placeholder="Full Name"
              className="h-full w-full bg-transparent text-sm text-slate-900 placeholder-slate-500 focus:outline-none"
            />
          </div>
          {nameError && (
            <p
              id="register-name-error"
              role="alert"
              aria-live="assertive"
              className="mt-1.5 pl-1 text-xs font-semibold text-red-700"
            >
              {nameError}
            </p>
          )}
        </div>

        {/* Email */}
        <div>
          <label htmlFor="register-email" className="sr-only">
            Alamat Email
          </label>
          <div
            className={`flex h-12 items-center gap-3 rounded-xl border px-3.5 transition focus-within:bg-white focus-within:ring-2 ${
              emailError
                ? "border-red-500 bg-red-50/40 focus-within:border-red-600 focus-within:ring-red-500/20"
                : "border-slate-200 bg-slate-100 focus-within:border-[#072c4d] focus-within:ring-[#072c4d]/25"
            }`}
          >
            <svg
              className={`h-5 w-5 shrink-0 ${emailError ? "text-red-600" : "text-slate-600"}`}
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z" />
            </svg>
            <input
              id="register-email"
              type="email"
              name="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              aria-required="true"
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? "register-email-error" : undefined}
              placeholder="Email Address"
              className="h-full w-full bg-transparent text-sm text-slate-900 placeholder-slate-500 focus:outline-none"
            />
          </div>
          {emailError && (
            <p
              id="register-email-error"
              role="alert"
              aria-live="assertive"
              className="mt-1.5 pl-1 text-xs font-semibold text-red-700"
            >
              {emailError}
            </p>
          )}
        </div>

        {/* Password + Icon Mata + Checklist Kekuatan Password */}
        <div>
          <label htmlFor="register-password" className="sr-only">
            Kata Sandi (minimal 8 karakter, huruf besar, huruf kecil, dan angka)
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
              id="register-password"
              type={showPassword ? "text" : "password"}
              name="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              aria-required="true"
              aria-invalid={Boolean(passwordError)}
              aria-describedby="register-password-rules"
              placeholder="Password"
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

          {/* Checklist Kekuatan Password Real-Time */}
          {showChecklist && (
            <ul
              id="register-password-rules"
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

        {/* Konfirmasi Password */}
        <div>
          <label htmlFor="register-confirm-password" className="sr-only">
            Konfirmasi Kata Sandi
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
              id="register-confirm-password"
              type={showPassword ? "text" : "password"}
              name="confirmPassword"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              aria-required="true"
              aria-invalid={Boolean(confirmError)}
              aria-describedby={
                confirmError ? "register-confirm-error" : undefined
              }
              placeholder="Confirm Password"
              className="h-full w-full bg-transparent text-sm text-slate-900 placeholder-slate-500 focus:outline-none"
            />
          </div>
          {confirmError && (
            <p
              id="register-confirm-error"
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
          className="h-12 w-full cursor-pointer rounded-xl bg-[#072c4d] text-sm font-bold text-white shadow-md transition hover:bg-[#04182b] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Membuat Akun..." : "Sign up"}
        </button>
      </form>

      {/* Pembatas Or */}
      <div className="my-4 flex items-center gap-3" role="separator">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-semibold text-slate-500">Or</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      {/* Daftar cepat dengan Google */}
      <form action={loginWithGoogleAction}>
        <input type="hidden" name="callbackUrl" value={onboardingRedirect} />
        <button
          type="submit"
          className="flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
        >
          <svg className="h-4 w-4" viewBox="0 0 48 48" aria-hidden="true">
            <path
              fill="#FFC107"
              d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
            />
            <path
              fill="#FF3D00"
              d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
            />
            <path
              fill="#4CAF50"
              d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
            />
            <path
              fill="#1976D2"
              d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
            />
          </svg>
          Sign up with Google
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-600">
        Already have an account?{" "}
        <Link
          href={signInHref}
          className="font-bold text-[#072c4d] underline-offset-2 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
